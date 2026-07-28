import { http } from './request'

export interface OrderItem {
  id: number
  orderNo: string
  amount: number
  status: string
  customerName: string
  customerPhone: string
  productName: string
  createdAt: string
}

export interface OrderStats {
  total: number
  amount: number
  pending: number
  refund: number
  todayOrders: number
  todayAmount: number
}

export function getOrderList(params: { page?: number; pageSize?: number; keyword?: string }) {
  return http.get<{ list: OrderItem[]; total: number }>('/order/list', params)
}

export function getOrderStats() {
  return http.get<OrderStats>('/order/stats')
}
