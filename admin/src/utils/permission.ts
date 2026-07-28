export type UserRole = 'ADMIN' | 'MANAGER' | 'SALES' | 'SERVICE'

export interface MenuItemConfig {
  path: string
  title: string
  roles: UserRole[]
  children?: MenuItemConfig[]
}

/** 前端菜单权限（与后端接口角色保持一致） */
export const MENU_PERMISSIONS: MenuItemConfig[] = [
  {
    path: '/dashboard',
    title: '首页',
    roles: ['ADMIN', 'MANAGER'],
  },
  {
    path: '/customer',
    title: '客户管理',
    roles: ['ADMIN', 'MANAGER', 'SALES', 'SERVICE'],
  },
  {
    path: '/order',
    title: '订单管理',
    roles: ['ADMIN', 'MANAGER', 'SALES'],
  },
  {
    path: '/sales',
    title: '销售管理',
    roles: ['ADMIN', 'MANAGER'],
  },
  {
    path: '/report',
    title: '数据分析',
    roles: ['ADMIN', 'MANAGER'],
  },
  {
    path: '/system',
    title: '系统设置',
    roles: ['ADMIN'],
    children: [
      { path: '/system/tenant', title: '企业信息', roles: ['ADMIN'] },
      { path: '/system/users', title: '员工管理', roles: ['ADMIN'] },
      { path: '/system/roles', title: '角色权限', roles: ['ADMIN'] },
      { path: '/system/billing', title: '套餐与计费', roles: ['ADMIN'] },
      { path: '/system/logs', title: '操作记录', roles: ['ADMIN'] },
    ],
  },
]

export function hasRole(userRole: string, roles?: string[]) {
  if (!roles || roles.length === 0) return true
  return roles.includes(userRole)
}

export function getMenusByRole(role: string) {
  return MENU_PERMISSIONS.filter((item) => hasRole(role, item.roles)).map((item) => ({
    ...item,
    children: item.children?.filter((child) => hasRole(role, child.roles)),
  }))
}

export function getDefaultHomeByRole(role: string) {
  const menus = getMenusByRole(role)
  return menus[0]?.path || '/login'
}

export function roleLabel(role: string) {
  const map: Record<string, string> = {
    ADMIN: '管理员',
    MANAGER: '经理',
    SALES: '销售',
    SERVICE: '客服',
  }
  return map[role] || role
}
