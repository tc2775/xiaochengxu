import request from './request'
import type {
  CreateOrderPayload,
  OrderDetail,
  OrderFilterQuery,
  OrderListItem,
  OrderProductOption,
  OrderStats,
  OrderStatus,
} from '@/components/order/constants'

export interface OrderListParams extends Partial<OrderFilterQuery> {
  page?: number
  pageSize?: number
  customerId?: number
  salesId?: number
}

export interface OrderListResult {
  list: OrderListItem[]
  total: number
}

export function getOrderList(params: OrderListParams) {
  return request.get('/order/list', { params }) as Promise<OrderListResult>
}

export function getOrderDetail(id: number) {
  return request.get(`/order/${id}`) as Promise<OrderDetail>
}

export function createOrder(data: CreateOrderPayload) {
  return request.post('/order/create', data) as Promise<OrderListItem>
}

export function updateOrder(
  id: number,
  data: { status?: OrderStatus; amount?: number },
) {
  return request.put(`/order/update/${id}`, data) as Promise<OrderListItem>
}

export function deleteOrder(id: number) {
  return request.delete(`/order/delete/${id}`) as Promise<{ success: boolean; id: number }>
}

export function getOrderStats() {
  return request.get('/order/stats') as Promise<OrderStats>
}

export function getOrderProducts() {
  return request.get('/order/products') as Promise<OrderProductOption[]>
}

export function getOrderSalesUsers() {
  return request.get('/order/sales-users') as Promise<Array<{ id: number; name: string; role: string }>>
}
