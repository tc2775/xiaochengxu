export type CustomerSource = 'WECHAT' | 'AD' | 'ORGANIC'
export type CustomerLevel = 'A' | 'B' | 'C'
export type CustomerStatus = 'POTENTIAL' | 'FOLLOWING' | 'DEAL' | 'LOST'

export interface FollowItem {
  id: number
  content: string
  createdAt: string
  operatorId?: number
  operator?: string
  time?: string
}

export interface CustomerListItem {
  id: number
  name: string
  phone: string
  source: CustomerSource
  level: CustomerLevel
  status: CustomerStatus
  ownerId: number
  owner: string
  lastFollowTime: string | null
  createdAt: string
  updatedAt?: string
}

export interface CustomerDetail {
  id: number
  name: string
  phone: string
  source: CustomerSource
  level: CustomerLevel
  status: CustomerStatus
  ownerId: number
  owner: {
    id: number
    name: string
    phone?: string | null
  }
  createdAt: string
  updatedAt?: string
  orderCount: number
  dealAmount: number
  lastFollowTime: string | null
  followRecords: FollowItem[]
}

export interface CustomerFilterQuery {
  keyword: string
  source: CustomerSource | ''
  level: CustomerLevel | ''
  status: CustomerStatus | ''
}

export interface CustomerFormModel {
  id?: number
  name: string
  phone: string
  source: CustomerSource | ''
  level: CustomerLevel | ''
  status: CustomerStatus | ''
  ownerId?: number
}

export const SOURCE_OPTIONS: Array<{ label: string; value: CustomerSource }> = [
  { label: '微信', value: 'WECHAT' },
  { label: '广告', value: 'AD' },
  { label: '自然流量', value: 'ORGANIC' },
]

export const LEVEL_OPTIONS: Array<{ label: string; value: CustomerLevel }> = [
  { label: 'A级', value: 'A' },
  { label: 'B级', value: 'B' },
  { label: 'C级', value: 'C' },
]

export const STATUS_OPTIONS: Array<{ label: string; value: CustomerStatus }> = [
  { label: '潜在', value: 'POTENTIAL' },
  { label: '跟进中', value: 'FOLLOWING' },
  { label: '成交', value: 'DEAL' },
  { label: '流失', value: 'LOST' },
]

export const emptyFilter = (): CustomerFilterQuery => ({
  keyword: '',
  source: '',
  level: '',
  status: '',
})

export function sourceLabel(value: CustomerSource | string) {
  return SOURCE_OPTIONS.find((item) => item.value === value)?.label || value
}

export function levelLabel(value: CustomerLevel | string) {
  return LEVEL_OPTIONS.find((item) => item.value === value)?.label || value
}

export function statusLabel(value: CustomerStatus | string) {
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
