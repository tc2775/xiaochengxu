import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { loginApi, type LoginPayload, type LoginResult } from '@/api/auth'

export interface UserInfo {
  id: number | string
  username: string
  role: string
  name?: string
  displayName?: string
  avatar?: string
  tenantId?: number
  tenantName?: string
}

const TOKEN_KEY = '88bi8_admin_token'
const USER_KEY = '88bi8_admin_user'

function readStoredUser(): UserInfo | null {
  const raw = localStorage.getItem(USER_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as UserInfo
  } catch {
    return null
  }
}

export const useUserStore = defineStore('user', () => {
  const token = ref<string>(localStorage.getItem(TOKEN_KEY) || '')
  const userInfo = ref<UserInfo | null>(readStoredUser())

  const username = computed(() => userInfo.value?.username || '')
  const role = computed(() => userInfo.value?.role || '')
  const tenantId = computed(() => userInfo.value?.tenantId)
  const tenantName = computed(() => userInfo.value?.tenantName || '未绑定企业')
  const displayName = computed(
    () => userInfo.value?.name || userInfo.value?.displayName || userInfo.value?.username || '管理员',
  )

  function setToken(value: string) {
    token.value = value
    localStorage.setItem(TOKEN_KEY, value)
  }

  function setUserInfo(info: UserInfo) {
    userInfo.value = {
      ...info,
      displayName: info.name || info.displayName || info.username,
    }
    localStorage.setItem(USER_KEY, JSON.stringify(userInfo.value))
  }

  async function login(payload: LoginPayload) {
    const result = (await loginApi(payload)) as LoginResult
    setToken(result.token)
    setUserInfo({
      id: result.user.id,
      username: result.user.username,
      role: result.user.role,
      name: result.user.name,
      displayName: result.user.name || result.user.username,
      tenantId: result.user.tenantId,
      tenantName: result.user.tenantName,
    })
    return result
  }

  function logout() {
    token.value = ''
    userInfo.value = null
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
  }

  return {
    token,
    userInfo,
    username,
    role,
    tenantId,
    tenantName,
    displayName,
    setToken,
    setUserInfo,
    login,
    logout,
  }
})
