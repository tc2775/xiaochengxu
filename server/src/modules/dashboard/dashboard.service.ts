import { Injectable } from '@nestjs/common';
import {
  CustomerSource,
  OrderStatus,
  UserRole,
} from '@prisma/client';
import { getCurrentTenantId } from '../../common/utils/tenant-scope';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthUserPayload } from '../auth/auth.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async overview(user: AuthUserPayload) {
    const tenantId = getCurrentTenantId(user);
    const todayStart = this.startOfDay(new Date());
    const yesterdayStart = this.startOfDay(this.daysAgo(1));

    const [
      customers,
      orders,
      completedOrders,
      newCustomers,
      yesterdayCustomers,
      yesterdayOrders,
      yesterdayNewCustomers,
      yesterdayCompleted,
      todayCompleted,
    ] = await Promise.all([
      this.prisma.customer.count({ where: { tenantId } }),
      this.prisma.order.count({ where: { tenantId } }),
      this.prisma.order.findMany({
        where: { tenantId, status: OrderStatus.COMPLETED },
        select: { amount: true },
      }),
      this.prisma.customer.count({
        where: { tenantId, createdAt: { gte: todayStart } },
      }),
      this.prisma.customer.count({
        where: { tenantId, createdAt: { lt: todayStart } },
      }),
      this.prisma.order.count({
        where: { tenantId, createdAt: { lt: todayStart } },
      }),
      this.prisma.customer.count({
        where: {
          tenantId,
          createdAt: { gte: yesterdayStart, lt: todayStart },
        },
      }),
      this.prisma.order.findMany({
        where: {
          tenantId,
          status: OrderStatus.COMPLETED,
          createdAt: { lt: todayStart },
        },
        select: { amount: true },
      }),
      this.prisma.order.count({
        where: { tenantId, status: OrderStatus.COMPLETED },
      }),
    ]);

    const amount = completedOrders.reduce(
      (sum, item) => sum + Number(item.amount),
      0,
    );
    const yesterdayAmount = yesterdayCompleted.reduce(
      (sum, item) => sum + Number(item.amount),
      0,
    );

    return {
      customers,
      orders,
      amount,
      newCustomers,
      completedOrders: todayCompleted,
      trends: {
        customers: this.calcTrend(customers, yesterdayCustomers),
        orders: this.calcTrend(orders, yesterdayOrders),
        amount: this.calcTrend(amount, yesterdayAmount),
        newCustomers: this.calcTrend(newCustomers, yesterdayNewCustomers),
      },
    };
  }

  async salesTrend(user: AuthUserPayload) {
    const tenantId = getCurrentTenantId(user);
    const start = this.startOfDay(this.daysAgo(6));
    const orders = await this.prisma.order.findMany({
      where: {
        tenantId,
        status: OrderStatus.COMPLETED,
        createdAt: { gte: start },
      },
      select: { amount: true, createdAt: true },
    });

    const list = Array.from({ length: 7 }, (_, index) => {
      const date = this.daysAgo(6 - index);
      const key = this.formatDate(date);
      return { date: key, amount: 0 };
    });

    const indexMap = new Map(list.map((item, idx) => [item.date, idx]));
    for (const order of orders) {
      const key = this.formatDate(order.createdAt);
      const idx = indexMap.get(key);
      if (idx !== undefined) {
        list[idx].amount += Number(order.amount);
      }
    }

    return { list };
  }

  async customerSource(user: AuthUserPayload) {
    const tenantId = getCurrentTenantId(user);
    const groups = await this.prisma.customer.groupBy({
      by: ['source'],
      where: { tenantId },
      _count: { _all: true },
    });

    const countMap = new Map<CustomerSource, number>();
    for (const row of groups) {
      countMap.set(row.source, row._count._all);
    }

    const total = groups.reduce((sum, row) => sum + row._count._all, 0);
    const buckets: Array<{ key: string; name: string; count: number }> = [
      {
        key: 'WECHAT',
        name: '微信',
        count: countMap.get(CustomerSource.WECHAT) || 0,
      },
      {
        key: 'AD',
        name: '广告',
        count: countMap.get(CustomerSource.AD) || 0,
      },
      {
        key: 'ORGANIC',
        name: '自然流量',
        count: countMap.get(CustomerSource.ORGANIC) || 0,
      },
      { key: 'OTHER', name: '其他', count: 0 },
    ];

    return {
      list: buckets.map((item) => ({
        name: item.name,
        value: total > 0 ? Math.round((item.count / total) * 1000) / 10 : 0,
        count: item.count,
      })),
    };
  }

  async ranking(user: AuthUserPayload) {
    const tenantId = getCurrentTenantId(user);
    const users = await this.prisma.user.findMany({
      where: { tenantId, role: { in: [UserRole.SALES, UserRole.MANAGER] } },
      include: {
        _count: {
          select: {
            customers: true,
            salesOrders: true,
          },
        },
      },
    });

    const userIds = users.map((item) => item.id);
    const amountMap = new Map<number, number>();

    if (userIds.length) {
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
        amountMap.set(row.salesId, Number(row._sum.amount || 0));
      }
    }

    const list = users
      .map((u) => ({
        id: u.id,
        name: u.name,
        customerCount: u._count.customers,
        orderCount: u._count.salesOrders,
        amount: amountMap.get(u.id) || 0,
      }))
      .sort((a, b) => b.amount - a.amount || b.orderCount - a.orderCount)
      .slice(0, 5)
      .map((item, index) => ({
        rank: index + 1,
        ...item,
      }));

    return { list };
  }

  private startOfDay(date: Date) {
    const result = new Date(date);
    result.setHours(0, 0, 0, 0);
    return result;
  }

  private daysAgo(days: number) {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - days);
    return date;
  }

  private formatDate(date: Date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  private calcTrend(current: number, previous: number) {
    if (previous === 0) {
      return {
        text: current > 0 ? '+100%' : '0%',
        type: current > 0 ? ('up' as const) : ('flat' as const),
      };
    }
    const diff = ((current - previous) / previous) * 100;
    const rounded = Math.round(diff * 10) / 10;
    if (rounded > 0) {
      return { text: `+${rounded}%`, type: 'up' as const };
    }
    if (rounded < 0) {
      return { text: `${rounded}%`, type: 'down' as const };
    }
    return { text: '0%', type: 'flat' as const };
  }
}
