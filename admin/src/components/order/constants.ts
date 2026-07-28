export type OrderStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'REFUND'

export interface OrderListItem {
  id: number
  orderNo: string
  amount: number
  status: OrderStatus
  customerId: number
  customerName: string
  customerPhone: string
  salesId: number
  salesName: string
  productName: string
  quantity: number
  createdAt: string
}

export interface OrderDetail {
  id: number
  orderNo: string
  amount: number
  status: OrderStatus
  customerId: number
  salesId: number
  createdAt: string
  updatedAt: string
  customer: {
    id: number
    name: string
    phone: string
  }
  sales: {
    id: number
    name: string
    phone?: string | null
  }
  items: Array<{
    id: number
    productId: number
    productName: string
    quantity: number
    price: number
  }>
}

export interface OrderFilterQuery {
  keyword: string
  status: OrderStatus | ''
}

export interface OrderStats {
  total: number
  amount: number
  pending: number
  refund: number
}

export interface OrderProductOption {
  id: number
  name: string
  price: number
  stock: number
}

export interface CreateOrderPayload {
  customerId: number
  salesId?: number
  amount: number
  status: OrderStatus
  items: Array<{
    productId: number
    quantity: number
    price: number
  }>
}

export const STATUS_OPTIONS: Array<{ label: string; value: OrderStatus }> = [
  { label: '待付款', value: 'PENDING' },
  { label: '处理中', value: 'PROCESSING' },
  { label: '已完成', value: 'COMPLETED' },
  { label: '已取消', value: 'CANCELLED' },
  { label: '退款中', value: 'REFUND' },
]

export const emptyOrderFilter = (): OrderFilterQuery => ({
  keyword: '',
  status: '',
})

export function statusLabel(value: OrderStatus | string) {
  return STATUS_OPTIONS.find((item) => item.value === value)?.label || value
}

export function formatDateTime(value?: string | null) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  const hh = String(date.getHours()).padStart(2, '0')
  const mm = String(date.getMinutes()).padStart(2, '0')
  return `${y}-${m}-${d} ${hh}:${mm}`
}
