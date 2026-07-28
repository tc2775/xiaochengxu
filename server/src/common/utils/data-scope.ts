import { UserRole } from '@prisma/client';
import { AuthUserPayload } from '../../modules/auth/auth.service';

/** 是否可查看全部业务数据（客户/订单） */
export function canViewAllData(role: string) {
  return role === UserRole.ADMIN || role === UserRole.MANAGER;
}

/** 销售数据范围：非全量角色仅看自己 */
export function salesScopeId(user: AuthUserPayload): number | undefined {
  return canViewAllData(user.role) ? undefined : user.id;
}

/** 客户数据范围：非全量角色仅看自己负责的客户 */
export function customerOwnerScopeId(user: AuthUserPayload): number | undefined {
  return canViewAllData(user.role) ? undefined : user.id;
}
