import request from './request'
import type {
  SalesDetail,
  SalesFilterQuery,
  SalesFormModel,
  SalesListItem,
  SalesStats,
} from '@/components/sales/constants'

export interface SalesListParams extends Partial<SalesFilterQuery> {
  page?: number
  pageSize?: number
}

export interface SalesListResult {
  list: SalesListItem[]
  total: number
}

export function getSalesList(params: SalesListParams) {
  return request.get('/sales/list', { params }) as Promise<SalesListResult>
}

export function getSalesDetail(id: number) {
  return request.get(`/sales/${id}`) as Promise<SalesDetail>
}

export function createSales(data: SalesFormModel) {
  return request.post('/sales/create', data) as Promise<SalesListItem>
}

export function updateSales(id: number, data: SalesFormModel) {
  return request.put(`/sales/update/${id}`, data) as Promise<SalesListItem>
}

export function deleteSales(id: number) {
  return request.delete(`/sales/delete/${id}`) as Promise<{ success: boolean; id: number }>
}

export function getSalesStats() {
  return request.get('/sales/stats') as Promise<SalesStats>
}
