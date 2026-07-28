export interface OverviewMetric {
  key: string
  label: string
  value: string
  trend: string
  trendType: 'up' | 'down'
  color: string
}

export interface NameValueItem {
  name: string
  value: number
}

export interface ProductRankItem {
  id: number
  name: string
  salesCount: number
  salesAmount: number
  orderCount: number
}

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

function buildLast30Days(): string[] {
  const base = new Date('2026-07-28')
  return Array.from({ length: 30 }, (_, i) => {
    const d = new Date(base)
    d.setDate(base.getDate() - (29 - i))
    return `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  })
}

export const overviewMetrics: OverviewMetric[] = [
  {
    key: 'gmv',
    label: 'GMV成交金额',
    value: '¥2,865,900',
    trend: '+12.6%',
    trendType: 'up',
    color: '#1677ff',
  },
  {
    key: 'orders',
    label: '订单数量',
    value: '1,286',
    trend: '+8.3%',
    trendType: 'up',
    color: '#722ed1',
  },
  {
    key: 'customers',
    label: '客户数量',
    value: '12,580',
    trend: '+5.1%',
    trendType: 'up',
    color: '#13c2c2',
  },
  {
    key: 'growth',
    label: '客户增长率',
    value: '18.4%',
    trend: '+2.2%',
    trendType: 'up',
    color: '#52c41a',
  },
  {
    key: 'conversion',
    label: '转化率',
    value: '26.8%',
    trend: '-0.6%',
    trendType: 'down',
    color: '#fa8c16',
  },
]

export const customerGrowthDays = buildLast30Days()
export const customerGrowthValues = customerGrowthDays.map(
  (_, i) => 80 + ((i * 17) % 60) + Math.floor(i / 5) * 4,
)

export const customerSources: NameValueItem[] = [
  { name: '微信', value: 40 },
  { name: '广告', value: 30 },
  { name: '自然搜索', value: 20 },
  { name: '其他', value: 10 },
]

export const customerLevels: NameValueItem[] = [
  { name: 'A级', value: 1860 },
  { name: 'B级', value: 4280 },
  { name: 'C级', value: 6440 },
]

export const orderTrendDays = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
export const orderTrendValues = [126, 148, 132, 168, 192, 155, 174]

export const orderStatusDistribution: NameValueItem[] = [
  { name: '已完成', value: 58 },
  { name: '处理中', value: 22 },
  { name: '退款', value: 8 },
  { name: '取消', value: 12 },
]

export const salesRanking: NameValueItem[] = [
  { name: '王强', value: 568000 },
  { name: '李明', value: 512000 },
  { name: '张伟', value: 468000 },
  { name: '陈涛', value: 426000 },
  { name: '赵敏', value: 398000 },
  { name: '刘洋', value: 372000 },
  { name: '黄磊', value: 346000 },
  { name: '周杰', value: 318000 },
  { name: '吴倩', value: 286000 },
  { name: '徐静', value: 258000 },
]

export const productRanking: ProductRankItem[] = [
  { id: 1, name: '企业会员套餐', salesCount: 860, salesAmount: 3431400, orderCount: 720 },
  { id: 2, name: 'CRM 旗舰版', salesCount: 420, salesAmount: 3775800, orderCount: 390 },
  { id: 3, name: '私域运营服务', salesCount: 510, salesAmount: 3054900, orderCount: 460 },
  { id: 4, name: 'CRM 标准版', salesCount: 980, salesAmount: 1959020, orderCount: 860 },
  { id: 5, name: '营销推广包', salesCount: 640, salesAmount: 1913600, orderCount: 580 },
  { id: 6, name: '门店数字化套餐', salesCount: 720, salesAmount: 935280, orderCount: 650 },
  { id: 7, name: '客资增长服务', salesCount: 390, salesAmount: 1755000, orderCount: 350 },
  { id: 8, name: '企业培训课程', salesCount: 280, salesAmount: 840000, orderCount: 260 },
  { id: 9, name: '短信触达包', salesCount: 1100, salesAmount: 550000, orderCount: 980 },
  { id: 10, name: '小程序商城插件', salesCount: 210, salesAmount: 838000, orderCount: 190 },
]
