import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  Prisma,
  UserRole,
  UserStatus,
} from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { getCurrentTenantId } from '../../common/utils/tenant-scope';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthUserPayload } from '../auth/auth.service';
import { QuotaService } from '../billing/quota.service';
import { CreateSystemUserDto } from './dto/create-system-user.dto';
import { OperationLogQueryDto } from './dto/operation-log-query.dto';
import { SystemUserListQueryDto } from './dto/user-list-query.dto';
import { UpdateSystemTenantDto } from './dto/update-system-tenant.dto';
import { UpdateSystemUserDto } from './dto/update-system-user.dto';

@Injectable()
export class SystemService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly quotaService: QuotaService,
  ) {}

  async getTenant(user: AuthUserPayload) {
    const tenantId = getCurrentTenantId(user);
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
    });
    if (!tenant) throw new NotFoundException('企业不存在');
    return this.mapTenant(tenant);
  }

  async updateTenant(user: AuthUserPayload, dto: UpdateSystemTenantDto) {
    const tenantId = getCurrentTenantId(user);
    const data: Prisma.TenantUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.logo !== undefined) data.logo = dto.logo;
    if (dto.contactName !== undefined) data.contactName = dto.contactName;
    if (dto.contactPhone !== undefined) data.contactPhone = dto.contactPhone;

    const tenant = await this.prisma.tenant.update({
      where: { id: tenantId },
      data,
    });

    await this.writeLog(user, 'system', 'update_tenant', `更新企业信息：${tenant.name}`);
    return this.mapTenant(tenant);
  }

  async listUsers(user: AuthUserPayload, query: SystemUserListQueryDto) {
    const tenantId = getCurrentTenantId(user);
    const page = query.page || 1;
    const pageSize = query.pageSize || 10;
    const where: Prisma.UserWhereInput = { tenantId };

    if (query.role) {
      where.role = query.role as UserRole;
    }
    if (query.keyword?.trim()) {
      const keyword = query.keyword.trim();
      where.OR = [
        { username: { contains: keyword } },
        { name: { contains: keyword } },
        { phone: { contains: keyword } },
      ];
    }

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        orderBy: { id: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          username: true,
          name: true,
          phone: true,
          role: true,
          status: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
    ]);

    return { list: rows, total };
  }

  async getUser(user: AuthUserPayload, id: number) {
    const tenantId = getCurrentTenantId(user);
    const row = await this.prisma.user.findFirst({
      where: { id, tenantId },
      select: {
        id: true,
        username: true,
        name: true,
        phone: true,
        role: true,
        status: true,
        avatar: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    if (!row) throw new NotFoundException('员工不存在');
    return row;
  }

  async createUser(user: AuthUserPayload, dto: CreateSystemUserDto) {
    const tenantId = getCurrentTenantId(user);
    const exists = await this.prisma.user.findUnique({
      where: { username: dto.username },
      select: { id: true },
    });
    if (exists) throw new ConflictException('用户名已存在');

    const quota = await this.quotaService.getUserQuota(tenantId);
    if (!quota.unlimited && !quota.available) {
      throw new BadRequestException(
        '当前套餐员工数量已达到限制，请升级套餐后再新增员工',
      );
    }

    if (!dto.password || !dto.password.trim()) {
      throw new BadRequestException('密码不能为空');
    }
    const passwordHash = await bcrypt.hash(dto.password, 10);

    const created = await this.prisma.user.create({
      data: {
        tenantId,
        username: dto.username,
        password: passwordHash,
        name: dto.name,
        phone: dto.phone,
        role: dto.role,
        status: UserStatus.ACTIVE,
        ...(dto.role === UserRole.SALES || dto.role === UserRole.MANAGER
          ? {
              salesProfile: {
                create: {
                  tenantId,
                  department: '未分配部门',
                },
              },
            }
          : {}),
      },
      select: {
        id: true,
        username: true,
        name: true,
        phone: true,
        role: true,
        status: true,
        createdAt: true,
      },
    });

    await this.writeLog(
      user,
      'system',
      'create_user',
      `创建员工：${created.name}（${created.username}）`,
    );
    return created;
  }

  async updateUser(user: AuthUserPayload, id: number, dto: UpdateSystemUserDto) {
    const tenantId = getCurrentTenantId(user);
    const existing = await this.prisma.user.findFirst({
      where: { id, tenantId },
      select: { id: true, username: true, name: true },
    });
    if (!existing) throw new NotFoundException('员工不存在');

    if (id === user.id && dto.status === UserStatus.DISABLED) {
      throw new BadRequestException('不能禁用当前登录账号');
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone } : {}),
        ...(dto.role !== undefined ? { role: dto.role } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
      },
      select: {
        id: true,
        username: true,
        name: true,
        phone: true,
        role: true,
        status: true,
        updatedAt: true,
      },
    });

    await this.writeLog(
      user,
      'system',
      'update_user',
      `更新员工：${updated.name}（${updated.username}）`,
    );
    return updated;
  }

  listRoles() {
    return [
      { value: UserRole.ADMIN, label: '管理员', description: '企业全部管理权限' },
      { value: UserRole.MANAGER, label: '经理', description: '经营数据与团队管理' },
      { value: UserRole.SALES, label: '销售', description: '客户与订单跟进' },
      { value: UserRole.SERVICE, label: '客服', description: '客户服务支持' },
    ];
  }

  async listLogs(user: AuthUserPayload, query: OperationLogQueryDto) {
    const tenantId = getCurrentTenantId(user);
    const page = query.page || 1;
    const pageSize = query.pageSize || 10;
    const where: Prisma.OperationLogWhereInput = { tenantId };

    if (query.module?.trim()) {
      where.module = query.module.trim();
    }
    if (query.keyword?.trim()) {
      where.description = { contains: query.keyword.trim() };
    }

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.operationLog.count({ where }),
      this.prisma.operationLog.findMany({
        where,
        orderBy: { id: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          user: { select: { id: true, name: true, username: true } },
        },
      }),
    ]);

    return {
      list: rows.map((item) => ({
        id: item.id,
        module: item.module,
        action: item.action,
        description: item.description,
        createdAt: item.createdAt,
        userId: item.userId,
        userName: item.user.name || item.user.username,
      })),
      total,
    };
  }

  private mapTenant(tenant: {
    id: number;
    name: string;
    logo: string | null;
    contactName: string | null;
    contactPhone: string | null;
    status: string;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: tenant.id,
      name: tenant.name,
      logo: tenant.logo,
      contactName: tenant.contactName,
      contactPhone: tenant.contactPhone,
      status: tenant.status,
      createdAt: tenant.createdAt,
      updatedAt: tenant.updatedAt,
    };
  }

  private async writeLog(
    user: AuthUserPayload,
    module: string,
    action: string,
    description: string,
  ) {
    await this.prisma.operationLog.create({
      data: {
        tenantId: getCurrentTenantId(user),
        userId: user.id,
        module,
        action,
        description,
      },
    });
  }
}
