export type SalesStatus = 'ACTIVE' | 'DISABLED'

export interface SalesListItem {
  id: number
  username: string
  name: string
  avatar: string
  phone: string
  department: string
  status: SalesStatus
  createdAt: string
  customerCount: number
  orderCount: number
  salesAmount: number
}

export interface SalesDetail extends SalesListItem {
  performanceTrend: number[]
  customers: Array<{
    id: number
    name: string
    phone: string
    level: string
    status: string
  }>
  orders: Array<{
    id: number
    orderNo: string
    productName: string
    amount: number
    status: string
    createdAt: string
  }>
}

export interface SalesFilterQuery {
  keyword: string
  department: string
  status: SalesStatus | ''
}

export interface SalesStats {
  total: number
  customers: number
  orders: number
  amount: number
}

export interface SalesFormModel {
  id?: number
  username?: string
  password?: string
  name: string
  phone: string
  department: string
  status: SalesStatus
}

export const DEPARTMENT_OPTIONS = ['销售一部', '销售二部', '销售三部', '大客户部']

export const STATUS_OPTIONS: Array<{ label: string; value: SalesStatus }> = [
  { label: '在职', value: 'ACTIVE' },
  { label: '离职', value: 'DISABLED' },
]

export const TREND_DAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']

export const emptySalesFilter = (): SalesFilterQuery => ({
  keyword: '',
  department: '',
  status: '',
})

export function statusLabel(value: SalesStatus | string) {
  return STATUS_OPTIONS.find((item) => item.value === value)?.label || value
}

export function formatDateTime(value?: string | null) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}
