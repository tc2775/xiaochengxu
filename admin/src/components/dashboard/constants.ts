export type TrendType = 'up' | 'down' | 'flat'

export interface MetricItem {
  key: string
  label: string
  value: string
  trend: string
  trendType: TrendType
  icon: 'user' | 'plus' | 'order' | 'money' | 'done'
  color: string
}

export interface RankingItem {
  rank: number
  id: number
  name: string
  customerCount: number
  orderCount: number
  amount: number
}

export interface ActivityItem {
  id: string
  content: string
  time: string
  type: 'customer' | 'order' | 'follow'
}

export interface OverviewData {
  customers: number
  orders: number
  amount: number
  newCustomers: number
  completedOrders: number
  trends: {
    customers: { text: string; type: TrendType }
    orders: { text: string; type: TrendType }
    amount: { text: string; type: TrendType }
    newCustomers: { text: string; type: TrendType }
  }
}

export interface SalesTrendPoint {
  date: string
  amount: number
}

export interface SourceItem {
  name: string
  value: number
  count: number
}

export function formatAmount(value: number) {
  return `¥${Number(value || 0).toLocaleString()}`
}

export function formatNumber(value: number) {
  return Number(value || 0).toLocaleString()
}

export function buildMetricCards(overview: OverviewData): MetricItem[] {
  return [
    {
      key: 'customers',
      label: '客户总数',
      value: formatNumber(overview.customers),
      trend: overview.trends.customers.text,
      trendType: overview.trends.customers.type,
      icon: 'user',
      color: '#1677ff',
    },
    {
      key: 'newCustomers',
      label: '今日新增客户',
      value: formatNumber(overview.newCustomers),
      trend: overview.trends.newCustomers.text,
      trendType: overview.trends.newCustomers.type,
      icon: 'plus',
      color: '#13c2c2',
    },
    {
      key: 'orders',
      label: '订单数量',
      value: formatNumber(overview.orders),
      trend: overview.trends.orders.text,
      trendType: overview.trends.orders.type,
      icon: 'order',
      color: '#722ed1',
    },
    {
      key: 'completedOrders',
      label: '完成订单数量',
      value: formatNumber(overview.completedOrders),
      trend: overview.trends.orders.text,
      trendType: overview.trends.orders.type,
      icon: 'done',
      color: '#52c41a',
    },
    {
      key: 'amount',
      label: '成交金额',
      value: formatAmount(overview.amount),
      trend: overview.trends.amount.text,
      trendType: overview.trends.amount.type,
      icon: 'money',
      color: '#fa8c16',
    },
  ]
}

export function weekdayLabel(dateStr: string) {
  const date = new Date(`${dateStr}T00:00:00`)
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  if (Number.isNaN(date.getTime())) return dateStr
  return weekdays[date.getDay()]
}

export function relativeTime(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  const diffMs = Date.now() - date.getTime()
  const minutes = Math.floor(diffMs / 60000)
  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes} 分钟前`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} 小时前`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days} 天前`
  return value.slice(0, 10)
}
