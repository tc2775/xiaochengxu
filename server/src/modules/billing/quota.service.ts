import { BadRequestException, Injectable } from '@nestjs/common';
import { SubscriptionStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

type CurrentPlan = NonNullable<Awaited<ReturnType<QuotaService['getCurrentPlan']>>>;

@Injectable()
export class QuotaService {
  constructor(private readonly prisma: PrismaService) {}

  async getCurrentPlan(tenantId: number) {
    const subscription = await this.prisma.subscription.findUnique({
      where: { tenantId },
      include: { plan: true },
    });

    if (!subscription?.plan) {
      return null;
    }

    const pastEnd = subscription.endAt.getTime() < Date.now();
    const expired =
      subscription.status === SubscriptionStatus.ACTIVE &&
      pastEnd &&
      !subscription.autoRenew;

    return {
      id: subscription.plan.id,
      name: subscription.plan.name,
      description: subscription.plan.description,
      price: Number(subscription.plan.price),
      customerLimit: subscription.plan.customerLimit,
      userLimit: subscription.plan.userLimit,
      status: subscription.plan.status,
      subscriptionStatus: expired
        ? SubscriptionStatus.EXPIRED
        : subscription.status,
      startAt: subscription.startAt,
      endAt: subscription.endAt,
    };
  }

  async getUserQuota(tenantId: number) {
    const [plan, current] = await Promise.all([
      this.getCurrentPlan(tenantId),
      this.prisma.user.count({ where: { tenantId } }),
    ]);

    this.assertValidPlan(plan);

    return this.buildQuota(current, plan.userLimit ?? null);
  }

  async getCustomerQuota(tenantId: number) {
    const [plan, current] = await Promise.all([
      this.getCurrentPlan(tenantId),
      this.prisma.customer.count({ where: { tenantId } }),
    ]);

    this.assertValidPlan(plan);

    return this.buildQuota(current, plan.customerLimit ?? null);
  }

  private assertValidPlan(
    plan: Awaited<ReturnType<QuotaService['getCurrentPlan']>>,
  ): asserts plan is CurrentPlan {
    if (
      !plan ||
      plan.subscriptionStatus === SubscriptionStatus.CANCELLED ||
      plan.subscriptionStatus === SubscriptionStatus.EXPIRED
    ) {
      throw new BadRequestException('当前企业没有有效套餐，请联系管理员');
    }
  }

  private buildQuota(current: number, limit: number | null) {
    const unlimited = limit === null || limit === 0;
    const available = unlimited || current < limit;

    return {
      current,
      limit,
      unlimited,
      available,
    };
  }

  async getQuota(tenantId: number) {
    const [plan, userCount, customerCount] = await Promise.all([
      this.getCurrentPlan(tenantId),
      this.prisma.user.count({ where: { tenantId } }),
      this.prisma.customer.count({ where: { tenantId } }),
    ]);

    return {
      planName: plan?.name ?? null,
      userCount,
      userLimit: plan?.userLimit ?? null,
      customerCount,
      customerLimit: plan?.customerLimit ?? null,
    };
  }

  /** 企业套餐摘要（小程序可读，不含价格/订单/自动续费） */
  async getSummary(tenantId: number) {
    const [plan, userCount, customerCount] = await Promise.all([
      this.getCurrentPlan(tenantId),
      this.prisma.user.count({ where: { tenantId } }),
      this.prisma.customer.count({ where: { tenantId } }),
    ]);

    const userLimit = plan?.userLimit ?? null;
    const customerLimit = plan?.customerLimit ?? null;

    return {
      planName: plan?.name ?? null,
      subscriptionStatus: plan?.subscriptionStatus ?? null,
      endAt: plan?.endAt ?? null,
      users: {
        current: userCount,
        limit: userLimit,
        unlimited: userLimit === null || userLimit === 0,
      },
      customers: {
        current: customerCount,
        limit: customerLimit,
        unlimited: customerLimit === null || customerLimit === 0,
      },
    };
  }
}
