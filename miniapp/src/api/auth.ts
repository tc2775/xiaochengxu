import { request } from './request'

export interface LoginResult {
  token: string
  user: {
    id: number
    username: string
    role: string
    name: string
    phone?: string | null
    avatar?: string | null
  }
}

export interface ProfileResult {
  id: number
  username: string
  name: string
  phone?: string | null
  avatar?: string | null
  role: string
  department: string
  customerCount: number
  orderCount: number
  salesAmount: number
}

export function wechatLogin(code: string) {
  return request<LoginResult>({
    url: '/auth/wechat-login',
    method: 'POST',
    data: { code },
    auth: false,
  })
}

export function accountLogin(username: string, password: string) {
  return request<LoginResult>({
    url: '/auth/login',
    method: 'POST',
    data: { username, password },
    auth: false,
  })
}

export function getProfile() {
  return request<ProfileResult>({
    url: '/auth/profile',
    method: 'GET',
  })
}
