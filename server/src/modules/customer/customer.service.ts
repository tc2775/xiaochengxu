import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CustomerLevel,
  CustomerSource,
  CustomerStatus,
  OrderStatus,
  Prisma,
  UserRole,
} from '@prisma/client';
import { customerOwnerScopeId, canViewAllData } from '../../common/utils/data-scope';
import { getCurrentTenantId } from '../../common/utils/tenant-scope';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthUserPayload } from '../auth/auth.service';
import { QuotaService } from '../billing/quota.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { CustomerListQueryDto } from './dto/customer-list-query.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';

@Injectable()
export class CustomerService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly quotaService: QuotaService,
  ) {}

  async list(query: CustomerListQueryDto, user: AuthUserPayload) {
    const tenantId = getCurrentTenantId(user);
    const page = query.page || 1;
    const pageSize = query.pageSize || 10;
    const where: Prisma.CustomerWhereInput = { tenantId };

    const ownerScope = customerOwnerScopeId(user);
    if (ownerScope !== undefined) {
      where.ownerId = ownerScope;
    }

    if (query.keyword?.trim()) {
      const keyword = query.keyword.trim();
      where.OR = [
        { name: { contains: keyword } },
        { phone: { contains: keyword } },
      ];
    }
    if (query.source) where.source = query.source;
    if (query.level) where.level = query.level;
    if (query.status) where.status = query.status;

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.customer.count({ where }),
      this.prisma.customer.findMany({
        where,
        include: {
          owner: { select: { id: true, name: true, username: true } },
          followRecords: {
            orderBy: { createdAt: 'desc' },
            take: 1,
            select: { createdAt: true },
          },
        },
        orderBy: { id: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    const list = rows.map((item) => ({
      id: item.id,
      name: item.name,
      phone: item.phone,
      source: item.source,
      level: item.level,
      status: item.status,
      ownerId: item.ownerId,
      owner: item.owner.name || item.owner.username,
      lastFollowTime: item.followRecords[0]?.createdAt || null,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    }));

    return { list, total };
  }

  async detail(id: number, user: AuthUserPayload) {
    const tenantId = getCurrentTenantId(user);
    const customer = await this.prisma.customer.findFirst({
      where: { id, tenantId },
      include: {
        owner: { select: { id: true, name: true, username: true, phone: true } },
        followRecords: {
          orderBy: { createdAt: 'desc' },
          include: {
            operator: { select: { id: true, name: true, username: true } },
          },
        },
        orders: {
          select: { id: true, amount: true, status: true },
        },
      },
    });

    if (!customer) {
      throw new NotFoundException('客户不存在');
    }
    this.assertCustomerAccess(customer.ownerId, user);

    const orderCount = customer.orders.length;
    const dealAmount = customer.orders
      .filter((order) => order.status === OrderStatus.COMPLETED)
      .reduce((sum, order) => sum + Number(order.amount), 0);

    return {
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
      source: customer.source,
      level: customer.level,
      status: customer.status,
      ownerId: customer.ownerId,
      owner: {
        id: customer.owner.id,
        name: customer.owner.name || customer.owner.username,
        phone: customer.owner.phone,
      },
      createdAt: customer.createdAt,
      updatedAt: customer.updatedAt,
      orderCount,
      dealAmount,
      lastFollowTime: customer.followRecords[0]?.createdAt || null,
      followRecords: customer.followRecords.map((record) => ({
        id: record.id,
        content: record.content,
        createdAt: record.createdAt,
        operatorId: record.operatorId,
        operator: record.operator.name || record.operator.username,
      })),
    };
  }

  async create(dto: CreateCustomerDto, user: AuthUserPayload) {
    const tenantId = getCurrentTenantId(user);
    let ownerId = dto.ownerId || user.id;
    if (!canViewAllData(user.role)) {
      ownerId = user.id;
    }
    await this.ensureOwnerExists(ownerId, tenantId);

    const quota = await this.quotaService.getCustomerQuota(tenantId);
    if (!quota.unlimited && !quota.available) {
      throw new BadRequestException(
        '当前套餐客户数量已达到限制，请升级套餐后再新增客户',
      );
    }

    const customer = await this.prisma.customer.create({
      data: {
        tenantId,
        name: dto.name,
        phone: dto.phone,
        source: dto.source,
        level: dto.level,
        status: dto.status,
        ownerId,
        followRecords: {
          create: {
            tenantId,
            content: '新建客户，待首次跟进',
            operatorId: user.id,
          },
        },
      },
      include: {
        owner: { select: { id: true, name: true, username: true } },
      },
    });

    return {
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
      source: customer.source,
      level: customer.level,
      status: customer.status,
      ownerId: customer.ownerId,
      owner: customer.owner.name || customer.owner.username,
      createdAt: customer.createdAt,
    };
  }

  async update(id: number, dto: UpdateCustomerDto, user: AuthUserPayload) {
    const tenantId = getCurrentTenantId(user);
    const existing = await this.prisma.customer.findFirst({
      where: { id, tenantId },
      select: { id: true, ownerId: true },
    });
    if (!existing) {
      throw new NotFoundException('客户不存在');
    }
    this.assertCustomerAccess(existing.ownerId, user);

    if (dto.ownerId && !canViewAllData(user.role)) {
      throw new ForbiddenException('无权变更客户负责人');
    }
    if (dto.ownerId) {
      await this.ensureOwnerExists(dto.ownerId, tenantId);
    }

    const data: Prisma.CustomerUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.phone !== undefined) data.phone = dto.phone;
    if (dto.source !== undefined) data.source = dto.source as CustomerSource;
    if (dto.level !== undefined) data.level = dto.level as CustomerLevel;
    if (dto.status !== undefined) data.status = dto.status as CustomerStatus;
    if (dto.ownerId !== undefined) {
      data.owner = { connect: { id: dto.ownerId } };
    }

    const customer = await this.prisma.customer.update({
      where: { id },
      data,
      include: {
        owner: { select: { id: true, name: true, username: true } },
      },
    });

    return {
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
      source: customer.source,
      level: customer.level,
      status: customer.status,
      ownerId: customer.ownerId,
      owner: customer.owner.name || customer.owner.username,
      updatedAt: customer.updatedAt,
    };
  }

  async remove(id: number, user: AuthUserPayload) {
    const tenantId = getCurrentTenantId(user);
    const existing = await this.prisma.customer.findFirst({
      where: { id, tenantId },
      select: { id: true, ownerId: true },
    });
    if (!existing) {
      throw new NotFoundException('客户不存在');
    }
    this.assertCustomerAccess(existing.ownerId, user);

    if (user.role === UserRole.SERVICE) {
      throw new ForbiddenException('客服角色无权删除客户');
    }

    await this.prisma.customer.delete({ where: { id } });
    return { success: true, id };
  }

  async addFollow(id: number, content: string, user: AuthUserPayload) {
    const tenantId = getCurrentTenantId(user);
    const existing = await this.prisma.customer.findFirst({
      where: { id, tenantId },
      select: { id: true, ownerId: true },
    });
    if (!existing) {
      throw new NotFoundException('客户不存在');
    }
    this.assertCustomerAccess(existing.ownerId, user);

    const record = await this.prisma.followRecord.create({
      data: {
        tenantId,
        customerId: id,
        content: content.trim(),
        operatorId: user.id,
      },
      include: {
        operator: { select: { id: true, name: true, username: true } },
      },
    });

    return {
      id: record.id,
      content: record.content,
      createdAt: record.createdAt,
      operatorId: record.operatorId,
      operator: record.operator.name || record.operator.username,
    };
  }

  private assertCustomerAccess(ownerId: number, user: AuthUserPayload) {
    if (canViewAllData(user.role)) return;
    if (ownerId !== user.id) {
      throw new ForbiddenException('无权访问该客户');
    }
  }

  private async ensureOwnerExists(ownerId: number, tenantId: number) {
    const owner = await this.prisma.user.findFirst({
      where: { id: ownerId, tenantId },
      select: { id: true },
    });
    if (!owner) {
      throw new BadRequestException('负责人不存在');
    }
  }
}
