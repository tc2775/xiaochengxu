import request from './request'

export interface LoginPayload {
  username: string
  password: string
}

export interface LoginResult {
  token: string
  user: {
    id: number
    username: string
    role: string
    name: string
    tenantId: number
    tenantName: string
  }
}

export function loginApi(data: LoginPayload) {
  return request.post('/auth/login', data) as Promise<LoginResult>
}
