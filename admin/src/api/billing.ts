import request from './request'

/** GET /api/billing/quota 原始响应 */
interface BillingQuotaRaw {
  planName: string | null
  userCount: number
  userLimit: number | null
  customerCount: number
  customerLimit: number | null
}

export interface BillingQuotaPlan {
  name: string | null
}

export interface BillingQuotaUsage {
  current: number
  limit: number | null
  /** 与后端规则一致：limit 为 null 或 0 表示不限 */
  unlimited: boolean
}

export interface BillingQuota {
  plan: BillingQuotaPlan
  users: BillingQuotaUsage
  customers: BillingQuotaUsage
}

export interface BillingPlan {
  id: number
  name: string
  description: string | null
  price: number
  customerLimit: number
  userLimit: number
  status: string
}

export interface CurrentBilling {
  tenantId: number
  tenantName: string
  planId: number | null
  planName: string | null
  planDescription: string | null
  price: number | null
  customerLimit: number | null
  userLimit: number | null
  startAt: string | null
  endAt: string | null
  status: string | null
  autoRenew: boolean | null
}

export type BillingOrderStatus = 'PENDING' | 'PAID' | 'CANCELLED' | 'CLOSED'

export type BillingOrderType = 'PURCHASE' | 'RENEWAL'

export interface BillingOrder {
  id: number
  orderNo: string
  tenantId: number
  planId: number
  planName: string | null
  amount: number
  status: BillingOrderStatus
  type: BillingOrderType
  payChannel: string | null
  paidAt: string | null
  createdAt: string
  updatedAt: string
}

export interface AutoRenewResult {
  tenantId: number
  planId: number
  planName: string
  autoRenew: boolean
  status: string
  startAt: string
  endAt: string
}

function toUsage(current: number, limit: number | null): BillingQuotaUsage {
  const unlimited = limit === null || limit === 0
  return { current, limit, unlimited }
}

export async function getBillingQuota(): Promise<BillingQuota> {
  const raw = (await request.get('/billing/quota')) as BillingQuotaRaw
  return {
    plan: {
      name: raw.planName,
    },
    users: toUsage(raw.userCount, raw.userLimit),
    customers: toUsage(raw.customerCount, raw.customerLimit),
  }
}

export function getBillingPlans() {
  return request.get('/billing/plans') as Promise<BillingPlan[]>
}

export function getCurrentBilling() {
  return request.get('/billing/current') as Promise<CurrentBilling>
}

export function updateAutoRenew(enabled: boolean) {
  return request.put('/billing/subscription/auto-renew', {
    enabled,
  }) as Promise<AutoRenewResult>
}

export function getBillingOrders() {
  return request.get('/billing/orders') as Promise<BillingOrder[]>
}

export function createBillingOrder(planId: number) {
  return request.post('/billing/orders', { planId }) as Promise<BillingOrder>
}

export function getBillingOrder(id: number) {
  return request.get(`/billing/orders/${id}`) as Promise<BillingOrder>
}

export function payBillingOrder(id: number) {
  return request.post(`/billing/orders/${id}/pay`) as Promise<BillingOrder>
}

export function cancelBillingOrder(id: number) {
  return request.post(`/billing/orders/${id}/cancel`) as Promise<BillingOrder>
}
