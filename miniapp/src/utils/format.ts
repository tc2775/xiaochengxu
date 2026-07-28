export function formatMoney(value?: number | string | null) {
  const num = Number(value || 0)
  return `¥${num.toLocaleString('zh-CN', { maximumFractionDigits: 2 })}`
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

export function roleLabel(role?: string) {
  const map: Record<string, string> = {
    ADMIN: '管理员',
    MANAGER: '经理',
    SALES: '销售',
    SERVICE: '客服',
  }
  return map[role || ''] || role || '-'
}

export const CUSTOMER_STATUS: Record<string, string> = {
  POTENTIAL: '潜在',
  FOLLOWING: '跟进中',
  DEAL: '成交',
  LOST: '流失',
}

export const ORDER_STATUS: Record<string, string> = {
  PENDING: '待处理',
  PROCESSING: '处理中',
  COMPLETED: '已完成',
  CANCELLED: '已取消',
  REFUND: '退款',
}

export const CUSTOMER_SOURCE: Record<string, string> = {
  WECHAT: '微信',
  AD: '广告',
  ORGANIC: '自然流量',
}
