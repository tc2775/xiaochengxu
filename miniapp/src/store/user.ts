import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { accountLogin, getProfile, wechatLogin, type ProfileResult } from '@/api/auth'
import { TOKEN_KEY, USER_KEY } from '@/utils/config'

export interface MiniUser {
  id: number
  username: string
  role: string
  name: string
  phone?: string | null
  avatar?: string | null
}

export const useUserStore = defineStore('user', () => {
  const token = ref('')
  const user = ref<MiniUser | null>(null)
  const profile = ref<ProfileResult | null>(null)

  const isLogin = computed(() => Boolean(token.value))
  const displayName = computed(() => user.value?.name || user.value?.username || '销售')

  function hydrate() {
    token.value = uni.getStorageSync(TOKEN_KEY) || ''
    const raw = uni.getStorageSync(USER_KEY)
    if (raw) {
      try {
        user.value = typeof raw === 'string' ? JSON.parse(raw) : raw
      } catch {
        user.value = null
      }
    }
  }

  function persist(loginToken: string, info: MiniUser) {
    token.value = loginToken
    user.value = info
    uni.setStorageSync(TOKEN_KEY, loginToken)
    uni.setStorageSync(USER_KEY, info)
  }

  async function loginByWechat() {
    const loginRes = await new Promise<UniApp.LoginRes>((resolve, reject) => {
      uni.login({
        provider: 'weixin',
        success: resolve,
        fail: reject,
      })
    })
    if (!loginRes.code) {
      throw new Error('获取微信登录凭证失败')
    }
    const result = await wechatLogin(loginRes.code)
    persist(result.token, result.user)
    return result
  }

  async function loginByAccount(username: string, password: string) {
    const result = await accountLogin(username, password)
    persist(result.token, result.user)
    return result
  }

  async function fetchProfile() {
    profile.value = await getProfile()
    if (user.value && profile.value) {
      user.value = {
        ...user.value,
        name: profile.value.name,
        phone: profile.value.phone,
        avatar: profile.value.avatar,
        role: profile.value.role,
      }
      uni.setStorageSync(USER_KEY, user.value)
    }
    return profile.value
  }

  function logout() {
    token.value = ''
    user.value = null
    profile.value = null
    uni.removeStorageSync(TOKEN_KEY)
    uni.removeStorageSync(USER_KEY)
  }

  return {
    token,
    user,
    profile,
    isLogin,
    displayName,
    hydrate,
    loginByWechat,
    loginByAccount,
    fetchProfile,
    logout,
  }
})
