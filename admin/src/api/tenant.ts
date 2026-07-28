import request from './request'

export interface TenantProfile {
  id: number
  name: string
  logo?: string | null
  contactName?: string | null
  contactPhone?: string | null
  status: string
  createdAt: string
  updatedAt: string
}

export function getTenantProfile() {
  return request.get('/tenant/profile') as Promise<TenantProfile>
}
