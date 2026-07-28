import request from './request'
import type {
  OverviewData,
  RankingItem,
  SalesTrendPoint,
  SourceItem,
} from '@/components/dashboard/constants'

export function getOverview() {
  return request.get('/dashboard/overview') as Promise<OverviewData>
}

export function getSalesTrend() {
  return request.get('/dashboard/sales-trend') as Promise<{ list: SalesTrendPoint[] }>
}

export function getCustomerSource() {
  return request.get('/dashboard/customer-source') as Promise<{ list: SourceItem[] }>
}

export function getRanking() {
  return request.get('/dashboard/ranking') as Promise<{ list: RankingItem[] }>
}
