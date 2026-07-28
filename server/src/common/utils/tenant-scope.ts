import { ForbiddenException } from '@nestjs/common';
import type { AuthUserPayload } from '../../modules/auth/auth.service';

/** 从当前登录用户解析租户 ID */
export function getCurrentTenantId(user: AuthUserPayload): number {
  if (!user?.tenantId) {
    throw new ForbiddenException('缺少租户信息，请重新登录');
  }
  return user.tenantId;
}

/** 在查询条件中附加租户过滤 */
export function withTenantScope<T extends Record<string, unknown>>(
  user: AuthUserPayload,
  where: T = {} as T,
): T & { tenantId: number } {
  return {
    ...where,
    tenantId: getCurrentTenantId(user),
  };
}
