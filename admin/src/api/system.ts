import request from './request'

export interface SystemTenant {
  id: number
  name: string
  logo?: string | null
  contactName?: string | null
  contactPhone?: string | null
  status: string
  createdAt: string
  updatedAt: string
}

export interface SystemUser {
  id: number
  username: string
  name: string
  phone?: string | null
  role: string
  status: string
  createdAt?: string
  updatedAt?: string
}

export interface SystemRole {
  value: string
  label: string
  description: string
}

export interface OperationLogItem {
  id: number
  module: string
  action: string
  description: string
  createdAt: string
  userId: number
  userName: string
}

export function getSystemTenant() {
  return request.get('/system/tenant') as Promise<SystemTenant>
}

export function updateSystemTenant(data: Partial<SystemTenant>) {
  return request.put('/system/tenant', data) as Promise<SystemTenant>
}

export function getSystemUsers(params: {
  page?: number
  pageSize?: number
  keyword?: string
  role?: string
}) {
  return request.get('/system/users', { params }) as Promise<{
    list: SystemUser[]
    total: number
  }>
}

export function getSystemUser(id: number) {
  return request.get(`/system/users/${id}`) as Promise<SystemUser>
}

export function createSystemUser(data: {
  username: string
  name: string
  phone: string
  role: string
  password?: string
}) {
  return request.post('/system/users', data) as Promise<SystemUser>
}

export function updateSystemUser(
  id: number,
  data: Partial<{ name: string; phone: string; role: string; status: string }>,
) {
  return request.put(`/system/users/${id}`, data) as Promise<SystemUser>
}

export function getSystemRoles() {
  return request.get('/system/roles') as Promise<SystemRole[]>
}

export function getOperationLogs(params: {
  page?: number
  pageSize?: number
  keyword?: string
  module?: string
}) {
  return request.get('/system/logs', { params }) as Promise<{
    list: OperationLogItem[]
    total: number
  }>
}
