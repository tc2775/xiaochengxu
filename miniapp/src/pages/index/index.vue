<template>
  <view class="page" v-if="ready">
    <view class="hero">
      <view class="hello">你好，{{ userStore.displayName }}</view>
      <view class="desc">今日经营概览</view>
      <MetricPanel :items="metrics" />
    </view>

    <view class="section">
      <view class="section-title">快捷入口</view>
      <view class="shortcuts">
        <view class="shortcut" @click="goCustomer">
          <view class="icon blue">客</view>
          <text>客户管理</text>
        </view>
        <view class="shortcut" @click="goOrder">
          <view class="icon orange">订</view>
          <text>订单管理</text>
        </view>
        <view class="shortcut" @click="goProfile">
          <view class="icon green">我</view>
          <text>个人中心</text>
        </view>
      </view>
    </view>

    <view class="section">
      <view class="section-head">
        <text class="section-title">最近客户</text>
        <text class="more" @click="goCustomer">全部</text>
      </view>
      <view v-if="customers.length" class="list">
        <view
          v-for="item in customers"
          :key="item.id"
          class="list-item"
          @click="goCustomerDetail(item.id)"
        >
          <view class="avatar">{{ item.name.slice(0, 1) }}</view>
          <view class="info">
            <view class="name">{{ item.name }}</view>
            <view class="meta">{{ item.phone }} · {{ statusText(item.status) }}</view>
          </view>
          <text class="level">{{ item.level }}级</text>
        </view>
      </view>
      <view v-else class="empty">暂无客户，去拓展第一位吧</view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import MetricPanel from '@/components/MetricPanel.vue'
import { getCustomerList, type CustomerItem } from '@/api/customer'
import { getOrderStats } from '@/api/order'
import { useUserStore } from '@/store/user'
import { CUSTOMER_STATUS, formatMoney } from '@/utils/format'

const userStore = useUserStore()
const ready = ref(false)
const customers = ref<CustomerItem[]>([])
const customerTotal = ref(0)
const orderTotal = ref(0)
const salesAmount = ref(0)
const todayAmount = ref(0)

const metrics = computed(() => [
  { label: '我的业绩', value: formatMoney(salesAmount.value) },
  { label: '今日成交', value: formatMoney(todayAmount.value) },
  { label: '客户数量', value: String(customerTotal.value) },
  { label: '订单数量', value: String(orderTotal.value) },
])

function statusText(status: string) {
  return CUSTOMER_STATUS[status] || status
}

function ensureLogin() {
  userStore.hydrate()
  if (!userStore.isLogin) {
    uni.reLaunch({ url: '/pages/login/login' })
    return false
  }
  return true
}

async function loadData() {
  if (!ensureLogin()) return
  try {
    const [stats, customerRes] = await Promise.all([
      getOrderStats(),
      getCustomerList({ page: 1, pageSize: 5 }),
    ])
    orderTotal.value = stats.total
    salesAmount.value = stats.amount
    todayAmount.value = stats.todayAmount || 0
    customerTotal.value = customerRes.total
    customers.value = customerRes.list
    ready.value = true
  } catch {
    ready.value = true
  }
}

function goCustomer() {
  uni.switchTab({ url: '/pages/customer/list' })
}

function goOrder() {
  uni.switchTab({ url: '/pages/order/list' })
}

function goProfile() {
  uni.switchTab({ url: '/pages/profile/profile' })
}

function goCustomerDetail(id: number) {
  uni.navigateTo({ url: `/pages/customer/detail?id=${id}` })
}

onShow(() => {
  void loadData()
})
</script>

<style scoped lang="scss">
.page {
  min-height: 100vh;
  padding-bottom: 40rpx;
}

.hero {
  background: linear-gradient(135deg, #1677ff 0%, #4096ff 100%);
  padding: 40rpx 32rpx 48rpx;
  color: #fff;
}

.hello {
  font-size: 40rpx;
  font-weight: 700;
}

.desc {
  margin: 8rpx 0 28rpx;
  opacity: 0.85;
  font-size: 24rpx;
}

.section {
  margin: 24rpx 24rpx 0;
  background: #fff;
  border-radius: 24rpx;
  padding: 28rpx;
}

.section-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.section-title {
  font-size: 30rpx;
  font-weight: 700;
  color: #1f2a37;
}

.more {
  color: #1677ff;
  font-size: 24rpx;
}

.shortcuts {
  display: flex;
  gap: 24rpx;
  margin-top: 24rpx;
}

.shortcut {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12rpx;
  font-size: 24rpx;
  color: #595959;
}

.icon {
  width: 84rpx;
  height: 84rpx;
  border-radius: 24rpx;
  color: #fff;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

.icon.blue {
  background: #1677ff;
}

.icon.orange {
  background: #fa8c16;
}

.icon.green {
  background: #52c41a;
}

.list {
  margin-top: 12rpx;
}

.list-item {
  display: flex;
  align-items: center;
  gap: 20rpx;
  padding: 22rpx 0;
  border-bottom: 1px solid #f0f0f0;
}

.list-item:last-child {
  border-bottom: none;
}

.avatar {
  width: 72rpx;
  height: 72rpx;
  border-radius: 50%;
  background: #e6f4ff;
  color: #1677ff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
}

.info {
  flex: 1;
}

.name {
  font-size: 28rpx;
  font-weight: 600;
}

.meta {
  margin-top: 6rpx;
  color: #8c8c8c;
  font-size: 22rpx;
}

.level {
  color: #fa8c16;
  font-weight: 600;
}

.empty {
  margin-top: 24rpx;
  text-align: center;
  color: #8c8c8c;
  font-size: 24rpx;
  padding: 24rpx 0;
}
</style>
