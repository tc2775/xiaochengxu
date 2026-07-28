import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { WechatLoginDto } from './dto/wechat-login.dto';
import { TenantStatus, UserRole, UserStatus } from '@prisma/client';

export interface AuthUserPayload {
  /** 用户 ID（兼容历史字段名 id） */
  id: number;
  userId: number;
  username: string;
  role: UserRole;
  name: string;
  tenantId: number;
  tenantName: string;
}

export interface LoginResult {
  token: string;
  user: {
    id: number;
    username: string;
    role: UserRole;
    name: string;
    phone?: string | null;
    avatar?: string | null;
    tenantId: number;
    tenantName: string;
  };
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async login(dto: LoginDto): Promise<LoginResult> {
    const user = await this.prisma.user.findUnique({
      where: { username: dto.username },
      include: { tenant: true },
    });

    if (!user) {
      throw new UnauthorizedException('用户名或密码错误');
    }

    const passwordValid = await bcrypt.compare(dto.password, user.password);
    if (!passwordValid) {
      throw new UnauthorizedException('用户名或密码错误');
    }

    this.assertActive(user.status, user.tenant.status);

    return this.buildLoginResult(user);
  }

  async wechatLogin(dto: WechatLoginDto): Promise<LoginResult> {
    const openid = await this.resolveOpenId(dto.code);

    let user = await this.prisma.user.findUnique({
      where: { openid },
      include: { tenant: true },
    });

    if (!user) {
      const demoUsername = process.env.WECHAT_DEMO_USERNAME || 'sales';
      const demoUser = await this.prisma.user.findUnique({
        where: { username: demoUsername },
        include: { tenant: true },
      });
      if (!demoUser) {
        throw new UnauthorizedException('微信登录失败：未找到可绑定的销售账号');
      }
      user = await this.prisma.user.update({
        where: { id: demoUser.id },
        data: { openid },
        include: { tenant: true },
      });
    }

    this.assertActive(user.status, user.tenant.status);
    return this.buildLoginResult(user);
  }

  async profile(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        tenant: true,
        salesProfile: true,
        _count: {
          select: {
            customers: true,
            salesOrders: true,
          },
        },
      },
    });
    if (!user) {
      throw new UnauthorizedException('用户不存在');
    }

    const completed = await this.prisma.order.findMany({
      where: {
        tenantId: user.tenantId,
        salesId: userId,
        status: 'COMPLETED',
      },
      select: { amount: true },
    });

    return {
      id: user.id,
      username: user.username,
      name: user.name,
      phone: user.phone,
      avatar: user.avatar,
      role: user.role,
      tenantId: user.tenantId,
      tenantName: user.tenant.name,
      department: user.salesProfile?.department || '',
      customerCount: user._count.customers,
      orderCount: user._count.salesOrders,
      salesAmount: completed.reduce((sum, item) => sum + Number(item.amount), 0),
    };
  }

  private assertActive(userStatus: UserStatus, tenantStatus: TenantStatus) {
    if (userStatus !== UserStatus.ACTIVE) {
      throw new ForbiddenException('账号已被禁用');
    }
    if (tenantStatus !== TenantStatus.ACTIVE) {
      throw new ForbiddenException('企业已被禁用');
    }
  }

  private buildLoginResult(user: {
    id: number;
    username: string;
    role: UserRole;
    name: string;
    phone: string | null;
    avatar: string | null;
    tenantId: number;
    tenant: { id: number; name: string };
  }): LoginResult {
    const payload: AuthUserPayload = {
      id: user.id,
      userId: user.id,
      username: user.username,
      role: user.role,
      name: user.name,
      tenantId: user.tenantId,
      tenantName: user.tenant.name,
    };

    return {
      token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        name: user.name,
        phone: user.phone,
        avatar: user.avatar,
        tenantId: user.tenantId,
        tenantName: user.tenant.name,
      },
    };
  }

  private async resolveOpenId(code: string): Promise<string> {
    const appId = process.env.WECHAT_APPID;
    const secret = process.env.WECHAT_SECRET;

    if (appId && secret) {
      const url =
        `https://api.weixin.qq.com/sns/jscode2session` +
        `?appid=${appId}&secret=${secret}&js_code=${encodeURIComponent(code)}&grant_type=authorization_code`;
      const response = await fetch(url);
      const data = (await response.json()) as {
        openid?: string;
        errmsg?: string;
        errcode?: number;
      };
      if (!data.openid) {
        throw new UnauthorizedException(
          data.errmsg || '微信登录失败，请检查 AppID/Secret',
        );
      }
      return data.openid;
    }

    return process.env.WECHAT_DEMO_OPENID || 'wx_demo_sales_openid';
  }
}
