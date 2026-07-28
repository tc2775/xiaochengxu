<template>
  <view class="page">
    <view class="hero">
      <view class="avatar">{{ avatarText }}</view>
      <view class="info">
        <view class="name">{{ profile?.name || userStore.displayName }}</view>
        <view class="meta">{{ roleText }} · {{ profile?.department || '未分配部门' }}</view>
      </view>
    </view>

    <view class="card stats">
      <view class="stat">
        <text class="label">客户数</text>
        <text class="value">{{ profile?.customerCount || 0 }}</text>
      </view>
      <view class="stat">
        <text class="label">订单数</text>
        <text class="value">{{ profile?.orderCount || 0 }}</text>
      </view>
      <view class="stat">
        <text class="label">业绩</text>
        <text class="value amount">{{ formatMoney(profile?.salesAmount || 0) }}</text>
      </view>
    </view>

    <view class="card billing">
      <view class="section-title">企业套餐</view>
      <view v-if="billingLoading" class="billing-hint">加载中...</view>
      <view v-else-if="billingError" class="billing-hint error">{{ billingError }}</view>
      <template v-else-if="billing">
        <view class="menu-item">
          <text>当前套餐</text>
          <text class="right">{{ billing.planName || '未订阅' }}</text>
        </view>
        <view class="menu-item">
          <text>订阅状态</text>
          <text class="right" :class="statusClass">{{ subscriptionStatusText }}</text>
        </view>
        <view class="menu-item">
          <text>到期时间</text>
          <text class="right">{{ endAtText }}</text>
        </view>
        <view class="menu-item">
          <text>员工使用量</text>
          <text class="right">{{ formatUsage(billing.users) }}</text>
        </view>
        <view class="menu-item">
          <text>客户使用量</text>
          <text class="right">{{ formatUsage(billing.customers) }}</text>
        </view>
      </template>
      <view v-else class="billing-hint">暂无套餐信息</view>
    </view>

    <view class="card menu">
      <view class="menu-item">
        <text>账号</text>
        <text class="right">{{ profile?.username || userStore.user?.username }}</text>
      </view>
      <view class="menu-item">
        <text>手机号</text>
        <text class="right">{{ profile?.phone || '-' }}</text>
      </view>
      <view class="menu-item">
        <text>角色</text>
        <text class="right">{{ roleText }}</text>
      </view>
    </view>

    <button class="logout" @click="handleLogout">退出登录</button>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import type { ProfileResult } from '@/api/auth'
import {
  getBillingSummary,
  type BillingQuotaUsage,
  type BillingSummary,
} from '@/api/billing'
import { useUserStore } from '@/store/user'
import { formatDateTime, formatMoney, roleLabel } from '@/utils/format'

const userStore = useUserStore()
const profile = ref<ProfileResult | null>(null)
const billing = ref<BillingSummary | null>(null)
const billingLoading = ref(false)
const billingError = ref('')

const avatarText = computed(() => (profile.value?.name || userStore.displayName).slice(0, 1))
const roleText = computed(() => roleLabel(profile.value?.role || userStore.user?.role))

const subscriptionStatusText = computed(() => {
  const status = billing.value?.subscriptionStatus
  if (status === 'ACTIVE') return '生效中'
  if (status === 'EXPIRED') return '已过期'
  return status || '-'
})

const statusClass = computed(() => {
  const status = billing.value?.subscriptionStatus
  if (status === 'ACTIVE') return 'status-active'
  if (status === 'EXPIRED') return 'status-expired'
  return ''
})

const endAtText = computed(() => {
  if (!billing.value) return '-'
  if (!billing.value.endAt) return '长期有效'
  return formatDateTime(billing.value.endAt)
})

function formatUsage(usage?: BillingQuotaUsage | null) {
  if (!usage) return '-'
  if (usage.unlimited) return `${usage.current} / 不限`
  const limit = usage.limit === null || usage.limit === undefined ? '-' : usage.limit
  return `${usage.current} / ${limit}`
}

async function loadBillingSummary() {
  billingLoading.value = true
  billingError.value = ''
  try {
    billing.value = await getBillingSummary()
  } catch {
    billing.value = null
    billingError.value = '套餐信息加载失败'
  } finally {
    billingLoading.value = false
  }
}

async function loadProfile() {
  userStore.hydrate()
  if (!userStore.isLogin) {
    uni.reLaunch({ url: '/pages/login/login' })
    return
  }
  try {
    profile.value = await userStore.fetchProfile()
  } catch {
    // 个人资料失败时不影响套餐区块单独展示
  }
  void loadBillingSummary()
}

function handleLogout() {
  uni.showModal({
    title: '提示',
    content: '确认退出登录？',
    success: (res) => {
      if (!res.confirm) return
      userStore.logout()
      uni.reLaunch({ url: '/pages/login/login' })
    },
  })
}

onShow(() => {
  void loadProfile()
})
</script>

<style scoped lang="scss">
.page {
  min-height: 100vh;
  padding: 24rpx;
}

.hero {
  background: linear-gradient(135deg, #1677ff, #69b1ff);
  border-radius: 24rpx;
  padding: 40rpx 32rpx;
  display: flex;
  gap: 24rpx;
  align-items: center;
  color: #fff;
  margin-bottom: 20rpx;
}

.avatar {
  width: 100rpx;
  height: 100rpx;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.25);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 40rpx;
  font-weight: 700;
}

.name {
  font-size: 36rpx;
  font-weight: 700;
}

.meta {
  margin-top: 8rpx;
  opacity: 0.9;
  font-size: 24rpx;
}

.card {
  background: #fff;
  border-radius: 20rpx;
  padding: 8rpx 28rpx;
  margin-bottom: 20rpx;
}

.stats {
  display: flex;
  padding: 28rpx;
}

.stat {
  flex: 1;
  text-align: center;
}

.label {
  display: block;
  color: #8c8c8c;
  font-size: 22rpx;
}

.value {
  display: block;
  margin-top: 10rpx;
  font-size: 30rpx;
  font-weight: 700;
}

.value.amount {
  color: #fa541c;
  font-size: 26rpx;
}

.section-title {
  padding: 24rpx 0 8rpx;
  font-size: 28rpx;
  font-weight: 700;
  color: #262626;
}

.billing-hint {
  padding: 24rpx 0 32rpx;
  color: #8c8c8c;
  font-size: 26rpx;
}

.billing-hint.error {
  color: #ff4d4f;
}

.menu-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 28rpx 0;
  border-bottom: 1px solid #f0f0f0;
  font-size: 28rpx;
}

.menu-item:last-child {
  border-bottom: none;
}

.right {
  color: #8c8c8c;
}

.status-active {
  color: #52c41a;
}

.status-expired {
  color: #ff4d4f;
}

.logout {
  margin-top: 40rpx;
  background: #fff;
  color: #ff4d4f;
  border-radius: 44rpx;
  font-size: 28rpx;
  border: none;
}

.logout::after {
  border: none;
}
</style>
