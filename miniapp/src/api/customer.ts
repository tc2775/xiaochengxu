import { http } from './request'

export interface CustomerItem {
  id: number
  name: string
  phone: string
  source: string
  level: string
  status: string
  ownerId: number
  owner: string
  lastFollowTime?: string | null
  createdAt: string
}

export interface CustomerDetail extends Omit<CustomerItem, 'owner'> {
  orderCount: number
  dealAmount: number
  followRecords: Array<{
    id: number
    content: string
    createdAt: string
    operator: string
  }>
  owner: string | { id: number; name: string; phone?: string | null }
}

export function getCustomerList(params: {
  page?: number
  pageSize?: number
  keyword?: string
}) {
  return http.get<{ list: CustomerItem[]; total: number }>('/customer/list', params)
}

export function getCustomerDetail(id: number) {
  return http.get<CustomerDetail>(`/customer/${id}`)
}

export function addCustomerFollow(id: number, content: string) {
  return http.post(`/customer/${id}/follow`, { content })
}
