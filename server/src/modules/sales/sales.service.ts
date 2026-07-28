import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  OrderStatus,
  Prisma,
  UserRole,
  UserStatus,
} from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { getCurrentTenantId } from '../../common/utils/tenant-scope';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthUserPayload } from '../auth/auth.service';
import { CreateSalesDto } from './dto/create-sales.dto';
import { SalesListQueryDto } from './dto/sales-list-query.dto';
import { UpdateSalesDto } from './dto/update-sales.dto';

@Injectable()
export class SalesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: SalesListQueryDto, user: AuthUserPayload) {
    const tenantId = getCurrentTenantId(user);
    const page = query.page || 1;
    const pageSize = query.pageSize || 10;
    const where = this.buildWhere(query, tenantId);

    const [total, users] = await this.prisma.$transaction([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        include: {
          salesProfile: true,
          _count: {
            select: {
              customers: true,
              salesOrders: true,
            },
          },
        },
        orderBy: { id: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    const userIds = users.map((item) => item.id);
    const amountMap = await this.getCompletedAmountMap(userIds, tenantId);

    const list = users
      .map((u) => this.mapListItem(u, amountMap.get(u.id) || 0))
      .sort((a, b) => b.salesAmount - a.salesAmount);

    return { list, total };
  }

  async stats(user: AuthUserPayload) {
    const tenantId = getCurrentTenantId(user);
    const where: Prisma.UserWhereInput = {
      tenantId,
      role: { in: [UserRole.SALES, UserRole.MANAGER] },
    };

    const users = await this.prisma.user.findMany({
      where,
      select: { id: true },
    });
    const userIds = users.map((item) => item.id);

    const [customers, orders, completedOrders] = await Promise.all([
      this.prisma.customer.count({
        where: { tenantId, ownerId: { in: userIds } },
      }),
      this.prisma.order.count({
        where: { tenantId, salesId: { in: userIds } },
      }),
      this.prisma.order.findMany({
        where: {
          tenantId,
          salesId: { in: userIds },
          status: OrderStatus.COMPLETED,
        },
        select: { amount: true },
      }),
    ]);

    return {
      total: users.length,
      customers,
      orders,
      amount: completedOrders.reduce((sum, item) => sum + Number(item.amount), 0),
    };
  }

  async detail(id: number, user: AuthUserPayload) {
    const tenantId = getCurrentTenantId(user);
    const salesUser = await this.prisma.user.findFirst({
      where: {
        id,
        tenantId,
        role: { in: [UserRole.SALES, UserRole.MANAGER] },
      },
      include: { salesProfile: true },
    });

    if (!salesUser) {
      throw new NotFoundException('销售人员不存在');
    }

    const [customers, orders, customerCount, orderCount, completedOrders, trendOrders] =
      await Promise.all([
        this.prisma.customer.findMany({
          where: { tenantId, ownerId: id },
          orderBy: { id: 'desc' },
          take: 50,
          select: {
            id: true,
            name: true,
            phone: true,
            level: true,
            status: true,
          },
        }),
        this.prisma.order.findMany({
          where: { tenantId, salesId: id },
          orderBy: { id: 'desc' },
          take: 50,
          include: {
            items: {
              include: { product: { select: { name: true } } },
              take: 1,
            },
          },
        }),
        this.prisma.customer.count({ where: { tenantId, ownerId: id } }),
        this.prisma.order.count({ where: { tenantId, salesId: id } }),
        this.prisma.order.findMany({
          where: { tenantId, salesId: id, status: OrderStatus.COMPLETED },
          select: { amount: true },
        }),
        this.prisma.order.findMany({
          where: {
            tenantId,
            salesId: id,
            status: OrderStatus.COMPLETED,
            createdAt: { gte: this.daysAgo(6) },
          },
          select: { amount: true, createdAt: true },
        }),
      ]);

    const salesAmount = completedOrders.reduce(
      (sum, item) => sum + Number(item.amount),
      0,
    );

    return {
      id: salesUser.id,
      username: salesUser.username,
      name: salesUser.name,
      avatar: salesUser.avatar || salesUser.name.slice(0, 1),
      phone: salesUser.phone,
      department: salesUser.salesProfile?.department || '-',
      status: salesUser.status,
      createdAt: salesUser.createdAt,
      customerCount,
      orderCount,
      salesAmount,
      performanceTrend: this.buildTrend(trendOrders),
      customers: customers.map((item) => ({
        id: item.id,
        name: item.name,
        phone: item.phone,
        level: item.level,
        status: item.status,
      })),
      orders: orders.map((item) => ({
        id: item.id,
        orderNo: item.orderNo,
        productName: item.items[0]?.product.name || '-',
        amount: Number(item.amount),
        status: item.status,
        createdAt: item.createdAt,
      })),
    };
  }

  async create(dto: CreateSalesDto, user: AuthUserPayload) {
    const tenantId = getCurrentTenantId(user);
    const exists = await this.prisma.user.findUnique({
      where: { username: dto.username },
      select: { id: true },
    });
    if (exists) {
      throw new ConflictException('用户名已存在');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const created = await this.prisma.user.create({
      data: {
        tenantId,
        username: dto.username,
        password: passwordHash,
        name: dto.name,
        phone: dto.phone,
        role: UserRole.SALES,
        status: dto.status || UserStatus.ACTIVE,
        salesProfile: {
          create: {
            tenantId,
            department: dto.department,
            customerCount: 0,
            orderCount: 0,
            salesAmount: 0,
          },
        },
      },
      include: { salesProfile: true },
    });

    return this.mapListItem(
      {
        ...created,
        _count: { customers: 0, salesOrders: 0 },
      },
      0,
    );
  }

  async update(id: number, dto: UpdateSalesDto, user: AuthUserPayload) {
    const tenantId = getCurrentTenantId(user);
    const salesUser = await this.prisma.user.findFirst({
      where: {
        id,
        tenantId,
        role: { in: [UserRole.SALES, UserRole.MANAGER] },
      },
      include: { salesProfile: true },
    });
    if (!salesUser) {
      throw new NotFoundException('销售人员不存在');
    }

    const data: Prisma.UserUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.phone !== undefined) data.phone = dto.phone;
    if (dto.status !== undefined) data.status = dto.status;
    if (dto.password) {
      data.password = await bcrypt.hash(dto.password, 10);
    }
    if (dto.department !== undefined) {
      data.salesProfile = salesUser.salesProfile
        ? { update: { department: dto.department } }
        : { create: { tenantId, department: dto.department } };
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data,
      include: {
        salesProfile: true,
        _count: {
          select: { customers: true, salesOrders: true },
        },
      },
    });

    const amountMap = await this.getCompletedAmountMap([id], tenantId);
    return this.mapListItem(updated, amountMap.get(id) || 0);
  }

  async remove(id: number, user: AuthUserPayload) {
    const tenantId = getCurrentTenantId(user);
    const salesUser = await this.prisma.user.findFirst({
      where: {
        id,
        tenantId,
        role: { in: [UserRole.SALES, UserRole.MANAGER] },
      },
      select: { id: true },
    });
    if (!salesUser) {
      throw new NotFoundException('销售人员不存在');
    }

    const [customerCount, orderCount] = await Promise.all([
      this.prisma.customer.count({ where: { tenantId, ownerId: id } }),
      this.prisma.order.count({ where: { tenantId, salesId: id } }),
    ]);

    if (customerCount > 0 || orderCount > 0) {
      throw new BadRequestException('该销售仍有关联客户或订单，无法删除');
    }

    await this.prisma.user.delete({ where: { id } });
    return { success: true, id };
  }

  private buildWhere(query: SalesListQueryDto, tenantId: number): Prisma.UserWhereInput {
    const where: Prisma.UserWhereInput = {
      tenantId,
      role: { in: [UserRole.SALES, UserRole.MANAGER] },
    };

    if (query.status) where.status = query.status;
    if (query.department) {
      where.salesProfile = { department: query.department };
    }
    if (query.keyword?.trim()) {
      const keyword = query.keyword.trim();
      where.OR = [
        { name: { contains: keyword } },
        { username: { contains: keyword } },
        { phone: { contains: keyword } },
      ];
    }

    return where;
  }

  private mapListItem(
    user: {
      id: number;
      username: string;
      name: string;
      avatar: string | null;
      phone: string | null;
      status: UserStatus;
      createdAt: Date;
      salesProfile: { department: string } | null;
      _count: { customers: number; salesOrders: number };
    },
    salesAmount: number,
  ) {
    return {
      id: user.id,
      username: user.username,
      name: user.name,
      avatar: user.avatar || user.name.slice(0, 1),
      phone: user.phone || '',
      department: user.salesProfile?.department || '-',
      status: user.status,
      createdAt: user.createdAt,
      customerCount: user._count.customers,
      orderCount: user._count.salesOrders,
      salesAmount,
    };
  }

  private async getCompletedAmountMap(userIds: number[], tenantId: number) {
    const map = new Map<number, number>();
    if (!userIds.length) return map;

    const rows = await this.prisma.order.groupBy({
      by: ['salesId'],
      where: {
        tenantId,
        salesId: { in: userIds },
        status: OrderStatus.COMPLETED,
      },
      _sum: { amount: true },
    });

    for (const row of rows) {
      map.set(row.salesId, Number(row._sum.amount || 0));
    }
    return map;
  }

  private daysAgo(days: number) {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - days);
    return date;
  }

  private buildTrend(
    orders: Array<{ amount: Prisma.Decimal | number; createdAt: Date }>,
  ) {
    const amounts = Array.from({ length: 7 }, () => 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (const order of orders) {
      const day = new Date(order.createdAt);
      day.setHours(0, 0, 0, 0);
      const diff = Math.round((today.getTime() - day.getTime()) / 86400000);
      const index = 6 - diff;
      if (index >= 0 && index < 7) {
        amounts[index] += Number(order.amount);
      }
    }
    return amounts;
  }
}
