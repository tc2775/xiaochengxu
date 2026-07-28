import request from './request'
import type {
  CustomerDetail,
  CustomerFormModel,
  CustomerListItem,
  CustomerLevel,
  CustomerSource,
  CustomerStatus,
} from '@/components/customer/constants'

export interface CustomerListParams {
  page?: number
  pageSize?: number
  keyword?: string
  source?: CustomerSource | ''
  level?: CustomerLevel | ''
  status?: CustomerStatus | ''
}

export interface CustomerListResult {
  list: CustomerListItem[]
  total: number
}

export function getCustomerList(params: CustomerListParams) {
  return request.get('/customer/list', { params }) as Promise<CustomerListResult>
}

export function getCustomerDetail(id: number) {
  return request.get(`/customer/${id}`) as Promise<CustomerDetail>
}

export function createCustomer(data: CustomerFormModel) {
  return request.post('/customer/create', data) as Promise<CustomerListItem>
}

export function updateCustomer(id: number, data: CustomerFormModel) {
  return request.put(`/customer/update/${id}`, data) as Promise<CustomerListItem>
}

export function deleteCustomer(id: number) {
  return request.delete(`/customer/delete/${id}`) as Promise<{ success: boolean; id: number }>
}
