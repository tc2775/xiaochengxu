import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  BillingOrderStatus,
  BillingOrderType,
  PlanStatus,
  Prisma,
  SubscriptionStatus,
} from '@prisma/client';
import { getCurrentTenantId } from '../../common/utils/tenant-scope';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthUserPayload } from '../auth/auth.service';
import { CreateBillingOrderDto } from './dto/create-billing-order.dto';
import { QuotaService } from './quota.service';

@Injectable()
export class BillingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly quotaService: QuotaService,
  ) {}

  /** 企业套餐摘要：供小程序等只读角色查看 */
  async getSummary(user: AuthUserPayload) {
    const tenantId = getCurrentTenantId(user);
    return this.quotaService.getSummary(tenantId);
  }

  async listPlans() {
    const plans = await this.prisma.plan.findMany({
      where: { status: PlanStatus.ACTIVE },
      orderBy: { price: 'asc' },
    });

    return plans.map((item) => ({
      id: item.id,
      name: item.name,
      description: item.description,
      price: Number(item.price),
      customerLimit: item.customerLimit,
      userLimit: item.userLimit,
      status: item.status,
    }));
  }

  async current(user: AuthUserPayload) {
    const tenantId = getCurrentTenantId(user);
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      include: {
        subscription: {
          include: { plan: true },
        },
      },
    });

    if (!tenant) {
      throw new NotFoundException('企业不存在');
    }

    const subscription = tenant.subscription;
    if (!subscription) {
      return {
        tenantId: tenant.id,
        tenantName: tenant.name,
        planId: null,
        planName: null,
        planDescription: null,
        price: null,
        customerLimit: null,
        userLimit: null,
        startAt: null,
        endAt: null,
        status: null,
        autoRenew: null,
      };
    }

    const pastEnd = subscription.endAt.getTime() < Date.now();
    // 未开自动续费且已过期：展示为 EXPIRED；开启自动续费则保持 ACTIVE（等待续费）
    const displayExpired =
      subscription.status === SubscriptionStatus.ACTIVE &&
      pastEnd &&
      !subscription.autoRenew;

    return {
      tenantId: tenant.id,
      tenantName: tenant.name,
      planId: subscription.planId,
      planName: subscription.plan.name,
      planDescription: subscription.plan.description,
      price: Number(subscription.plan.price),
      customerLimit: subscription.plan.customerLimit,
      userLimit: subscription.plan.userLimit,
      startAt: subscription.startAt,
      endAt: subscription.endAt,
      status: displayExpired
        ? SubscriptionStatus.EXPIRED
        : subscription.status,
      autoRenew: subscription.autoRenew,
    };
  }

  async checkExpiration(user: AuthUserPayload) {
    const tenantId = getCurrentTenantId(user);
    const subscription = await this.prisma.subscription.findUnique({
      where: { tenantId },
      include: { plan: { select: { id: true, name: true } } },
    });
    if (!subscription) {
      throw new BadRequestException('当前企业没有有效套餐');
    }

    const now = Date.now();
    const pastEnd = subscription.endAt.getTime() < now;
    const isActive = subscription.status === SubscriptionStatus.ACTIVE;

    if (!isActive || !pastEnd) {
      return {
        tenantId,
        planId: subscription.planId,
        planName: subscription.plan.name,
        status: subscription.status,
        autoRenew: subscription.autoRenew,
        startAt: subscription.startAt,
        endAt: subscription.endAt,
        action: 'NONE' as const,
        message: '订阅状态无需变更',
      };
    }

    if (subscription.autoRenew) {
      return {
        tenantId,
        planId: subscription.planId,
        planName: subscription.plan.name,
        status: subscription.status,
        autoRenew: subscription.autoRenew,
        startAt: subscription.startAt,
        endAt: subscription.endAt,
        action: 'WAITING_RENEWAL' as const,
        message: '等待续费处理',
      };
    }

    const updated = await this.prisma.subscription.update({
      where: { tenantId },
      data: { status: SubscriptionStatus.EXPIRED },
      include: { plan: { select: { id: true, name: true } } },
    });

    return {
      tenantId,
      planId: updated.planId,
      planName: updated.plan.name,
      status: updated.status,
      autoRenew: updated.autoRenew,
      startAt: updated.startAt,
      endAt: updated.endAt,
      action: 'MARKED_EXPIRED' as const,
      message: '订阅已到期，状态已更新为 EXPIRED',
    };
  }

  /** 批量处理到期订阅：未续费→EXPIRED；已开自动续费→按 renewalKey 幂等创建 RENEWAL 订单 */
  async expireDueSubscriptions() {
    const now = new Date();
    const due = await this.prisma.subscription.findMany({
      where: {
        status: SubscriptionStatus.ACTIVE,
        endAt: { lt: now },
      },
      select: {
        id: true,
        tenantId: true,
        planId: true,
        endAt: true,
        autoRenew: true,
        plan: { select: { id: true, price: true } },
      },
    });

    const checked = due.length;
    const toExpire = due.filter((item) => !item.autoRenew);
    const toRenew = due.filter((item) => item.autoRenew);

    let expired = 0;
    if (toExpire.length > 0) {
      const result = await this.prisma.subscription.updateMany({
        where: {
          id: { in: toExpire.map((item) => item.id) },
          status: SubscriptionStatus.ACTIVE,
          autoRenew: false,
          endAt: { lt: now },
        },
        data: { status: SubscriptionStatus.EXPIRED },
      });
      expired = result.count;
    }

    let renewalOrdersCreated = 0;
    let renewalOrdersSkipped = 0;

    for (const item of toRenew) {
      const renewalKey = `renewal:${item.id}:${item.endAt.getTime()}`;
      const existing = await this.prisma.billingOrder.findUnique({
        where: { renewalKey },
        select: { id: true },
      });
      if (existing) {
        renewalOrdersSkipped += 1;
        continue;
      }

      try {
        const orderNo = await this.generateBillingOrderNo();
        await this.prisma.billingOrder.create({
          data: {
            orderNo,
            tenantId: item.tenantId,
            planId: item.planId,
            amount: item.plan.price,
            status: BillingOrderStatus.PENDING,
            type: BillingOrderType.RENEWAL,
            renewalKey,
            payChannel: null,
            paidAt: null,
          },
        });
        renewalOrdersCreated += 1;
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2002'
        ) {
          renewalOrdersSkipped += 1;
          continue;
        }
        throw error;
      }
    }

    return {
      checked,
      expired,
      renewalOrdersCreated,
      renewalOrdersSkipped,
    };
  }

  /** 关闭超过 24 小时未支付的 PURCHASE 订单 */
  async closeExpiredPurchaseOrders() {
    const checkedAt = new Date();
    const threshold = new Date(checkedAt.getTime() - 24 * 60 * 60 * 1000);

    const result = await this.prisma.billingOrder.updateMany({
      where: {
        type: BillingOrderType.PURCHASE,
        status: BillingOrderStatus.PENDING,
        createdAt: { lt: threshold },
      },
      data: {
        status: BillingOrderStatus.CLOSED,
      },
    });

    return {
      checkedAt,
      closed: result.count,
    };
  }

  async updateAutoRenew(user: AuthUserPayload, enabled: boolean) {
    const tenantId = getCurrentTenantId(user);
    const subscription = await this.prisma.subscription.findUnique({
      where: { tenantId },
      include: { plan: { select: { id: true, name: true } } },
    });
    if (!subscription) {
      throw new BadRequestException('当前企业没有有效套餐，无法设置自动续费');
    }

    const updated = await this.prisma.subscription.update({
      where: { tenantId },
      data: { autoRenew: enabled },
      include: { plan: { select: { id: true, name: true } } },
    });

    return {
      tenantId,
      planId: updated.planId,
      planName: updated.plan.name,
      autoRenew: updated.autoRenew,
      status: updated.status,
      startAt: updated.startAt,
      endAt: updated.endAt,
    };
  }

  async createOrder(user: AuthUserPayload, dto: CreateBillingOrderDto) {
    const tenantId = getCurrentTenantId(user);
    const plan = await this.prisma.plan.findFirst({
      where: { id: dto.planId, status: PlanStatus.ACTIVE },
    });
    if (!plan) {
      throw new BadRequestException('套餐不存在或已停用');
    }

    const orderNo = await this.generateBillingOrderNo();
    const order = await this.prisma.billingOrder.create({
      data: {
        orderNo,
        tenantId,
        planId: plan.id,
        amount: plan.price,
        status: BillingOrderStatus.PENDING,
        type: BillingOrderType.PURCHASE,
        renewalKey: null,
        payChannel: null,
        paidAt: null,
      },
      include: {
        plan: { select: { id: true, name: true, price: true } },
      },
    });

    return this.mapBillingOrder(order);
  }

  async listOrders(user: AuthUserPayload) {
    const tenantId = getCurrentTenantId(user);
    const rows = await this.prisma.billingOrder.findMany({
      where: { tenantId },
      orderBy: { id: 'desc' },
      include: {
        plan: { select: { id: true, name: true, price: true } },
      },
    });
    return rows.map((item) => this.mapBillingOrder(item));
  }

  async getOrder(user: AuthUserPayload, id: number) {
    const tenantId = getCurrentTenantId(user);
    const order = await this.prisma.billingOrder.findFirst({
      where: { id, tenantId },
      include: {
        plan: { select: { id: true, name: true, price: true } },
      },
    });
    if (!order) {
      throw new NotFoundException('计费订单不存在');
    }
    return this.mapBillingOrder(order);
  }

  /** 取消待支付计费订单：仅 PENDING → CANCELLED，不影响 Subscription */
  async cancelOrder(user: AuthUserPayload, id: number) {
    const tenantId = getCurrentTenantId(user);
    const existing = await this.prisma.billingOrder.findFirst({
      where: { id, tenantId },
      include: {
        plan: { select: { id: true, name: true, price: true } },
      },
    });
    if (!existing) {
      throw new NotFoundException('计费订单不存在');
    }

    if (existing.status === BillingOrderStatus.PAID) {
      throw new BadRequestException('订单已支付，无法取消');
    }
    if (existing.status === BillingOrderStatus.CANCELLED) {
      throw new BadRequestException('订单已取消，无法再次取消');
    }
    if (existing.status === BillingOrderStatus.CLOSED) {
      throw new BadRequestException('订单已关闭，无法取消');
    }
    if (existing.status !== BillingOrderStatus.PENDING) {
      throw new BadRequestException('当前订单状态不可取消');
    }

    const updated = await this.prisma.billingOrder.updateMany({
      where: {
        id,
        tenantId,
        status: BillingOrderStatus.PENDING,
      },
      data: {
        status: BillingOrderStatus.CANCELLED,
      },
    });

    if (updated.count === 0) {
      const again = await this.prisma.billingOrder.findFirst({
        where: { id, tenantId },
        include: {
          plan: { select: { id: true, name: true, price: true } },
        },
      });
      if (!again) {
        throw new NotFoundException('计费订单不存在');
      }
      if (again.status === BillingOrderStatus.PAID) {
        throw new BadRequestException('订单已支付，无法取消');
      }
      if (again.status === BillingOrderStatus.CANCELLED) {
        throw new BadRequestException('订单已取消，无法再次取消');
      }
      if (again.status === BillingOrderStatus.CLOSED) {
        throw new BadRequestException('订单已关闭，无法取消');
      }
      throw new BadRequestException('订单状态已变更，无法取消');
    }

    const order = await this.prisma.billingOrder.findFirstOrThrow({
      where: { id, tenantId },
      include: {
        plan: { select: { id: true, name: true, price: true } },
      },
    });
    return this.mapBillingOrder(order);
  }

  async payOrder(user: AuthUserPayload, id: number) {
    const tenantId = getCurrentTenantId(user);
    const existing = await this.prisma.billingOrder.findFirst({
      where: { id, tenantId },
      include: {
        plan: { select: { id: true, name: true, price: true } },
      },
    });
    if (!existing) {
      throw new NotFoundException('计费订单不存在');
    }

    if (existing.status === BillingOrderStatus.PAID) {
      return this.mapBillingOrder(existing);
    }

    if (
      existing.status === BillingOrderStatus.CANCELLED ||
      existing.status === BillingOrderStatus.CLOSED
    ) {
      throw new BadRequestException('订单已取消或关闭，无法支付');
    }

    if (existing.status !== BillingOrderStatus.PENDING) {
      throw new BadRequestException('当前订单状态不可支付');
    }

    if (existing.type === BillingOrderType.RENEWAL) {
      if (!existing.renewalKey) {
        throw new BadRequestException('续费订单缺少 renewalKey，无法支付');
      }
    }

    const paidAt = new Date();

    const order = await this.prisma.$transaction(async (tx) => {
      let renewalSubscription: {
        id: number;
        planId: number;
        startAt: Date;
        endAt: Date;
      } | null = null;

      if (existing.type === BillingOrderType.RENEWAL) {
        const subscription = await tx.subscription.findUnique({
          where: { tenantId },
        });
        if (!subscription) {
          throw new BadRequestException('当前企业没有订阅，无法支付续费订单');
        }
        if (subscription.planId !== existing.planId) {
          throw new BadRequestException(
            '续费订单套餐与当前订阅不一致，无法支付',
          );
        }
        renewalSubscription = subscription;
      }

      const updated = await tx.billingOrder.updateMany({
        where: {
          id,
          tenantId,
          status: BillingOrderStatus.PENDING,
        },
        data: {
          status: BillingOrderStatus.PAID,
          payChannel: 'MOCK',
          paidAt,
        },
      });

      if (updated.count === 0) {
        const again = await tx.billingOrder.findFirst({
          where: { id, tenantId },
          include: {
            plan: { select: { id: true, name: true, price: true } },
          },
        });
        if (again?.status === BillingOrderStatus.PAID) {
          return again;
        }
        throw new BadRequestException('订单状态已变更，无法支付');
      }

      if (existing.type === BillingOrderType.RENEWAL && renewalSubscription) {
        const baseDate =
          renewalSubscription.endAt.getTime() > paidAt.getTime()
            ? renewalSubscription.endAt
            : paidAt;
        const newEndAt = new Date(baseDate);
        newEndAt.setFullYear(newEndAt.getFullYear() + 1);

        await tx.subscription.update({
          where: { tenantId },
          data: {
            status: SubscriptionStatus.ACTIVE,
            endAt: newEndAt,
          },
        });
      } else {
        const startAt = paidAt;
        const endAt = new Date(paidAt);
        endAt.setFullYear(endAt.getFullYear() + 1);

        await tx.subscription.upsert({
          where: { tenantId },
          create: {
            tenantId,
            planId: existing.planId,
            startAt,
            endAt,
            status: SubscriptionStatus.ACTIVE,
          },
          update: {
            planId: existing.planId,
            startAt,
            endAt,
            status: SubscriptionStatus.ACTIVE,
          },
        });
      }

      return tx.billingOrder.findFirstOrThrow({
        where: { id, tenantId },
        include: {
          plan: { select: { id: true, name: true, price: true } },
        },
      });
    });

    return this.mapBillingOrder(order);
  }

  private async generateBillingOrderNo() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const h = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    const s = String(now.getSeconds()).padStart(2, '0');
    const prefix = `BO${y}${m}${d}${h}${min}${s}`;

    for (let i = 0; i < 5; i++) {
      const suffix = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
      const orderNo = `${prefix}${suffix}`;
      const exists = await this.prisma.billingOrder.findUnique({
        where: { orderNo },
        select: { id: true },
      });
      if (!exists) return orderNo;
    }

    return `${prefix}${Date.now().toString().slice(-6)}`;
  }

  private mapBillingOrder(order: {
    id: number;
    orderNo: string;
    tenantId: number;
    planId: number;
    amount: { toString(): string } | number;
    status: BillingOrderStatus;
    type: BillingOrderType;
    renewalKey?: string | null;
    payChannel: string | null;
    paidAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    plan?: { id: number; name: string; price: { toString(): string } | number };
  }) {
    return {
      id: order.id,
      orderNo: order.orderNo,
      tenantId: order.tenantId,
      planId: order.planId,
      planName: order.plan?.name ?? null,
      amount: Number(order.amount),
      status: order.status,
      type: order.type,
      payChannel: order.payChannel,
      paidAt: order.paidAt,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    };
  }
}
