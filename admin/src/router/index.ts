import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useUserStore } from '@/store/user'
import { getDefaultHomeByRole, hasRole } from '@/utils/permission'
import { ElMessage } from 'element-plus'

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/login/Login.vue'),
    meta: { title: '登录', public: true },
  },
  {
    path: '/',
    component: () => import('@/layout/AdminLayout.vue'),
    redirect: () => {
      const userStore = useUserStore()
      return getDefaultHomeByRole(userStore.role)
    },
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/dashboard/index.vue'),
        meta: { title: '首页', roles: ['ADMIN', 'MANAGER'] },
      },
      {
        path: 'customer',
        name: 'Customer',
        component: () => import('@/views/customer/CustomerList.vue'),
        meta: { title: '客户管理', roles: ['ADMIN', 'MANAGER', 'SALES', 'SERVICE'] },
      },
      {
        path: 'customer/detail/:id',
        name: 'CustomerDetail',
        component: () => import('@/views/customer/CustomerDetail.vue'),
        meta: { title: '客户详情', roles: ['ADMIN', 'MANAGER', 'SALES', 'SERVICE'] },
      },
      {
        path: 'customer/edit/:id?',
        name: 'CustomerEdit',
        component: () => import('@/views/customer/CustomerEdit.vue'),
        meta: { title: '客户编辑', roles: ['ADMIN', 'MANAGER', 'SALES', 'SERVICE'] },
      },
      {
        path: 'order',
        name: 'Order',
        component: () => import('@/views/order/OrderList.vue'),
        meta: { title: '订单管理', roles: ['ADMIN', 'MANAGER', 'SALES'] },
      },
      {
        path: 'order/detail/:id',
        name: 'OrderDetail',
        component: () => import('@/views/order/OrderDetail.vue'),
        meta: { title: '订单详情', roles: ['ADMIN', 'MANAGER', 'SALES'] },
      },
      {
        path: 'sales',
        name: 'Sales',
        component: () => import('@/views/sales/SalesList.vue'),
        meta: { title: '销售管理', roles: ['ADMIN', 'MANAGER'] },
      },
      {
        path: 'sales/detail/:id',
        name: 'SalesDetail',
        component: () => import('@/views/sales/SalesDetail.vue'),
        meta: { title: '销售详情', roles: ['ADMIN', 'MANAGER'] },
      },
      {
        path: 'report',
        name: 'Report',
        component: () => import('@/views/report/ReportIndex.vue'),
        meta: { title: '数据分析', roles: ['ADMIN', 'MANAGER'] },
      },
      {
        path: 'system',
        redirect: '/system/tenant',
        meta: { title: '系统设置', roles: ['ADMIN'] },
      },
      {
        path: 'system/tenant',
        name: 'SystemTenant',
        component: () => import('@/views/system/TenantSetting.vue'),
        meta: { title: '企业信息', roles: ['ADMIN'] },
      },
      {
        path: 'system/users',
        name: 'SystemUsers',
        component: () => import('@/views/system/UserManage.vue'),
        meta: { title: '员工管理', roles: ['ADMIN'] },
      },
      {
        path: 'system/roles',
        name: 'SystemRoles',
        component: () => import('@/views/system/RoleManage.vue'),
        meta: { title: '角色权限', roles: ['ADMIN'] },
      },
      {
        path: 'system/logs',
        name: 'SystemLogs',
        component: () => import('@/views/system/OperationLog.vue'),
        meta: { title: '操作记录', roles: ['ADMIN'] },
      },
      {
        path: 'system/billing',
        name: 'SystemBilling',
        component: () => import('@/views/billing/BillingCenter.vue'),
        meta: { title: '套餐与计费', roles: ['ADMIN'] },
      },
    ],
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((to, _from, next) => {
  const userStore = useUserStore()
  const isPublic = Boolean(to.meta.public)

  if (!isPublic && !userStore.token) {
    next({ path: '/login', query: { redirect: to.fullPath } })
    return
  }

  if (to.path === '/login' && userStore.token) {
    next(getDefaultHomeByRole(userStore.role))
    return
  }

  const roles = to.meta.roles as string[] | undefined
  if (roles && userStore.token && !hasRole(userStore.role, roles)) {
    ElMessage.warning('当前角色无权访问该页面')
    next(getDefaultHomeByRole(userStore.role))
    return
  }

  next()
})

export default router
