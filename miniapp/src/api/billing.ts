import { http } from './request'

export interface BillingQuotaUsage {
  current: number
  limit: number | null
  unlimited: boolean
}

export interface BillingSummary {
  planName: string | null
  subscriptionStatus: string | null
  endAt: string | null
  users: BillingQuotaUsage
  customers: BillingQuotaUsage
}

/** GET /api/billing/summary — 当前租户套餐摘要（token 由 request 自动携带） */
export function getBillingSummary() {
  return http.get<BillingSummary>('/billing/summary')
}
