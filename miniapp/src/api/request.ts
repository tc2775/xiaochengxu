import { API_BASE_URL, TOKEN_KEY } from '@/utils/config'

interface RequestOptions {
  url: string
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  data?: Record<string, unknown> | unknown
  auth?: boolean
}

function getToken() {
  return uni.getStorageSync(TOKEN_KEY) || ''
}

export function request<T = unknown>(options: RequestOptions): Promise<T> {
  const { url, method = 'GET', data, auth = true } = options
  const token = getToken()

  return new Promise((resolve, reject) => {
    uni.request({
      url: `${API_BASE_URL}${url}`,
      method,
      data: data as UniApp.RequestOptions['data'],
      header: {
        'Content-Type': 'application/json',
        ...(auth && token ? { Authorization: `Bearer ${token}` } : {}),
      },
      success: (res) => {
        const status = res.statusCode || 0
        const body = res.data as Record<string, unknown>

        if (status >= 200 && status < 300) {
          resolve(body as T)
          return
        }

        if (status === 401) {
          uni.removeStorageSync(TOKEN_KEY)
          uni.showToast({ title: '请重新登录', icon: 'none' })
          setTimeout(() => {
            uni.reLaunch({ url: '/pages/login/login' })
          }, 400)
        }

        const message =
          (Array.isArray(body?.message) ? body.message.join(', ') : body?.message) ||
          `请求失败(${status})`
        uni.showToast({ title: String(message), icon: 'none' })
        reject(new Error(String(message)))
      },
      fail: (err) => {
        uni.showToast({ title: '网络异常，请检查服务', icon: 'none' })
        reject(err)
      },
    })
  })
}

export const http = {
  get: <T>(url: string, data?: Record<string, unknown>) =>
    request<T>({ url, method: 'GET', data }),
  post: <T>(url: string, data?: Record<string, unknown>) =>
    request<T>({ url, method: 'POST', data }),
  put: <T>(url: string, data?: Record<string, unknown>) =>
    request<T>({ url, method: 'PUT', data }),
  delete: <T>(url: string, data?: Record<string, unknown>) =>
    request<T>({ url, method: 'DELETE', data }),
}
