import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OrderStatus, Prisma, UserRole } from '@prisma/client';
import { canViewAllData, salesScopeId } from '../../common/utils/data-scope';
import { getCurrentTenantId } from '../../common/utils/tenant-scope';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthUserPayload } from '../auth/auth.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderListQueryDto } from './dto/order-list-query.dto';
import { UpdateOrderDto } from './dto/update-order.dto';

@Injectable()
export class OrderService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: OrderListQueryDto, user: AuthUserPayload) {
    const page = query.page || 1;
    const pageSize = query.pageSize || 10;
    const where = this.buildWhere(query, user);

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.order.count({ where }),
      this.prisma.order.findMany({
        where,
        include: {
          customer: { select: { id: true, name: true, phone: true } },
          sales: { select: { id: true, name: true, username: true } },
          items: {
            include: { product: { select: { id: true, name: true } } },
            take: 1,
          },
        },
        orderBy: { id: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    const list = rows.map((item) => this.mapListItem(item));
    return { list, total };
  }

  async stats(user: AuthUserPayload) {
    const scopeWhere = this.scopeWhere(user);
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [total, completed, pending, processing, refund, todayCompleted] =
      await Promise.all([
        this.prisma.order.count({ where: scopeWhere }),
        this.prisma.order.findMany({
          where: { ...scopeWhere, status: OrderStatus.COMPLETED },
          select: { amount: true },
        }),
        this.prisma.order.count({
          where: { ...scopeWhere, status: OrderStatus.PENDING },
        }),
        this.prisma.order.count({
          where: { ...scopeWhere, status: OrderStatus.PROCESSING },
        }),
        this.prisma.order.count({
          where: { ...scopeWhere, status: OrderStatus.REFUND },
        }),
        this.prisma.order.findMany({
          where: {
            ...scopeWhere,
            status: OrderStatus.COMPLETED,
            createdAt: { gte: todayStart },
          },
          select: { amount: true },
        }),
      ]);

    return {
      total,
      amount: completed.reduce((sum, item) => sum + Number(item.amount), 0),
      pending: pending + processing,
      refund,
      todayOrders: todayCompleted.length,
      todayAmount: todayCompleted.reduce(
        (sum, item) => sum + Number(item.amount),
        0,
      ),
    };
  }

  async detail(id: number, user: AuthUserPayload) {
    const tenantId = getCurrentTenantId(user);
    const order = await this.prisma.order.findFirst({
      where: { id, tenantId },
      include: {
        customer: { select: { id: true, name: true, phone: true } },
        sales: { select: { id: true, name: true, username: true, phone: true } },
        items: {
          include: { product: { select: { id: true, name: true, price: true } } },
        },
      },
    });

    if (!order) {
      throw new NotFoundException('订单不存在');
    }
    this.assertOrderAccess(order.salesId, user);

    return {
      id: order.id,
      orderNo: order.orderNo,
      amount: Number(order.amount),
      status: order.status,
      customerId: order.customerId,
      salesId: order.salesId,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      customer: order.customer,
      sales: {
        id: order.sales.id,
        name: order.sales.name || order.sales.username,
        phone: order.sales.phone,
      },
      items: order.items.map((item) => ({
        id: item.id,
        productId: item.productId,
        productName: item.product.name,
        quantity: item.quantity,
        price: Number(item.price),
      })),
    };
  }

  async create(dto: CreateOrderDto, user: AuthUserPayload) {
    const tenantId = getCurrentTenantId(user);
    let salesId = dto.salesId || user.id;
    if (!canViewAllData(user.role)) {
      salesId = user.id;
    }
    await this.ensureCustomerExists(dto.customerId, user, tenantId);
    await this.ensureSalesExists(salesId, tenantId);

    const productIds = dto.items.map((item) => item.productId);
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds }, tenantId },
      select: { id: true },
    });
    if (products.length !== new Set(productIds).size) {
      throw new BadRequestException('存在无效商品');
    }

    const orderNo = await this.generateOrderNo(tenantId);

    const order = await this.prisma.order.create({
      data: {
        tenantId,
        orderNo,
        customerId: dto.customerId,
        salesId,
        amount: dto.amount,
        status: dto.status,
        items: {
          create: dto.items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            price: item.price,
          })),
        },
      },
      include: {
        customer: { select: { id: true, name: true, phone: true } },
        sales: { select: { id: true, name: true, username: true } },
        items: {
          include: { product: { select: { id: true, name: true } } },
          take: 1,
        },
      },
    });

    return this.mapListItem(order);
  }

  async update(id: number, dto: UpdateOrderDto, user: AuthUserPayload) {
    const tenantId = getCurrentTenantId(user);
    const existing = await this.prisma.order.findFirst({
      where: { id, tenantId },
      select: { id: true, salesId: true },
    });
    if (!existing) throw new NotFoundException('订单不存在');
    this.assertOrderAccess(existing.salesId, user);

    const data: Prisma.OrderUpdateInput = {};
    if (dto.status !== undefined) data.status = dto.status;
    if (dto.amount !== undefined) data.amount = dto.amount;

    const order = await this.prisma.order.update({
      where: { id },
      data,
      include: {
        customer: { select: { id: true, name: true, phone: true } },
        sales: { select: { id: true, name: true, username: true } },
        items: {
          include: { product: { select: { id: true, name: true } } },
          take: 1,
        },
      },
    });

    return this.mapListItem(order);
  }

  async remove(id: number, user: AuthUserPayload) {
    const tenantId = getCurrentTenantId(user);
    const existing = await this.prisma.order.findFirst({
      where: { id, tenantId },
      select: { id: true, salesId: true },
    });
    if (!existing) throw new NotFoundException('订单不存在');
    this.assertOrderAccess(existing.salesId, user);

    await this.prisma.order.delete({ where: { id } });
    return { success: true, id };
  }

  async listProducts(user: AuthUserPayload) {
    const tenantId = getCurrentTenantId(user);
    const products = await this.prisma.product.findMany({
      where: { tenantId, status: 'ON_SALE' },
      orderBy: { id: 'asc' },
      select: { id: true, name: true, price: true, stock: true },
    });
    return products.map((item) => ({
      id: item.id,
      name: item.name,
      price: Number(item.price),
      stock: item.stock,
    }));
  }

  async listSalesUsers(user: AuthUserPayload) {
    const tenantId = getCurrentTenantId(user);
    if (!canViewAllData(user.role)) {
      return [
        {
          id: user.id,
          name: user.name || user.username,
          role: user.role,
        },
      ];
    }

    const users = await this.prisma.user.findMany({
      where: {
        tenantId,
        status: 'ACTIVE',
        role: { in: [UserRole.ADMIN, UserRole.MANAGER, UserRole.SALES] },
      },
      orderBy: { id: 'asc' },
      select: { id: true, name: true, username: true, role: true },
    });
    return users.map((item) => ({
      id: item.id,
      name: item.name || item.username,
      role: item.role,
    }));
  }

  private scopeWhere(user: AuthUserPayload): Prisma.OrderWhereInput {
    const tenantId = getCurrentTenantId(user);
    const salesId = salesScopeId(user);
    return salesId !== undefined ? { tenantId, salesId } : { tenantId };
  }

  private buildWhere(
    query: OrderListQueryDto,
    user: AuthUserPayload,
  ): Prisma.OrderWhereInput {
    const where: Prisma.OrderWhereInput = {
      ...this.scopeWhere(user),
    };

    if (query.status) where.status = query.status;
    if (query.customerId) where.customerId = query.customerId;

    const scopedSalesId = salesScopeId(user);
    if (scopedSalesId !== undefined) {
      where.salesId = scopedSalesId;
    } else if (query.salesId) {
      where.salesId = query.salesId;
    }

    if (query.keyword?.trim()) {
      const keyword = query.keyword.trim();
      where.OR = [
        { orderNo: { contains: keyword } },
        { customer: { name: { contains: keyword } } },
        { customer: { phone: { contains: keyword } } },
      ];
    }

    return where;
  }

  private mapListItem(order: {
    id: number;
    orderNo: string;
    amount: Prisma.Decimal | number;
    status: OrderStatus;
    customerId: number;
    salesId: number;
    createdAt: Date;
    customer: { id: number; name: string; phone: string };
    sales: { id: number; name: string; username: string };
    items: Array<{
      quantity: number;
      product: { id: number; name: string };
    }>;
  }) {
    const firstItem = order.items[0];
    return {
      id: order.id,
      orderNo: order.orderNo,
      amount: Number(order.amount),
      status: order.status,
      customerId: order.customerId,
      customerName: order.customer.name,
      customerPhone: order.customer.phone,
      salesId: order.salesId,
      salesName: order.sales.name || order.sales.username,
      productName: firstItem?.product.name || '-',
      quantity: firstItem?.quantity || 0,
      createdAt: order.createdAt,
    };
  }

  private assertOrderAccess(salesId: number, user: AuthUserPayload) {
    if (canViewAllData(user.role)) return;
    if (salesId !== user.id) {
      throw new ForbiddenException('无权访问该订单');
    }
  }

  private async generateOrderNo(tenantId: number) {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const prefix = `${y}${m}${d}`;
    const count = await this.prisma.order.count({
      where: { tenantId, orderNo: { startsWith: prefix } },
    });
    return `${prefix}${String(count + 1).padStart(4, '0')}`;
  }

  private async ensureCustomerExists(
    customerId: number,
    user: AuthUserPayload,
    tenantId: number,
  ) {
    const customer = await this.prisma.customer.findFirst({
      where: { id: customerId, tenantId },
      select: { id: true, ownerId: true },
    });
    if (!customer) throw new BadRequestException('客户不存在');
    if (!canViewAllData(user.role) && customer.ownerId !== user.id) {
      throw new ForbiddenException('只能为自己负责的客户创建订单');
    }
  }

  private async ensureSalesExists(salesId: number, tenantId: number) {
    const exists = await this.prisma.user.findFirst({
      where: { id: salesId, tenantId },
      select: { id: true },
    });
    if (!exists) throw new BadRequestException('销售人员不存在');
  }
}
