<template>
  <view class="page">
    <view class="summary card">
      <view class="summary-item">
        <text class="label">订单数</text>
        <text class="value">{{ stats.total }}</text>
      </view>
      <view class="summary-item">
        <text class="label">成交额</text>
        <text class="value">{{ formatMoney(stats.amount) }}</text>
      </view>
      <view class="summary-item">
        <text class="label">今日成交</text>
        <text class="value">{{ formatMoney(stats.todayAmount) }}</text>
      </view>
    </view>

    <view v-if="list.length" class="list">
      <view v-for="item in list" :key="item.id" class="card order-card">
        <view class="top">
          <text class="order-no">{{ item.orderNo }}</text>
          <text class="status" :class="item.status">{{ statusText(item.status) }}</text>
        </view>
        <view class="row">客户：{{ item.customerName }}</view>
        <view class="row">产品：{{ item.productName }}</view>
        <view class="bottom">
          <text class="amount">{{ formatMoney(item.amount) }}</text>
          <text class="time">{{ formatDateTime(item.createdAt) }}</text>
        </view>
      </view>
    </view>
    <view v-else class="empty">{{ loading ? '加载中...' : '暂无订单' }}</view>
  </view>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { getOrderList, getOrderStats, type OrderItem } from '@/api/order'
import { useUserStore } from '@/store/user'
import { ORDER_STATUS, formatDateTime, formatMoney } from '@/utils/format'

const userStore = useUserStore()
const list = ref<OrderItem[]>([])
const loading = ref(false)
const stats = reactive({
  total: 0,
  amount: 0,
  todayAmount: 0,
})

function statusText(status: string) {
  return ORDER_STATUS[status] || status
}

async function loadData() {
  userStore.hydrate()
  if (!userStore.isLogin) {
    uni.reLaunch({ url: '/pages/login/login' })
    return
  }
  loading.value = true
  try {
    const [statsRes, listRes] = await Promise.all([
      getOrderStats(),
      getOrderList({ page: 1, pageSize: 50 }),
    ])
    stats.total = statsRes.total
    stats.amount = statsRes.amount
    stats.todayAmount = statsRes.todayAmount || 0
    list.value = listRes.list
  } finally {
    loading.value = false
  }
}

onShow(() => {
  void loadData()
})
</script>

<style scoped lang="scss">
.page {
  min-height: 100vh;
  padding: 24rpx;
}

.card {
  background: #fff;
  border-radius: 20rpx;
  padding: 28rpx;
  margin-bottom: 16rpx;
}

.summary {
  display: flex;
}

.summary-item {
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
  font-size: 28rpx;
  font-weight: 700;
}

.top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12rpx;
}

.order-no {
  font-weight: 700;
  font-size: 28rpx;
}

.status {
  font-size: 22rpx;
  color: #1677ff;
  background: #e6f4ff;
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
}

.status.COMPLETED {
  color: #52c41a;
  background: #f6ffed;
}

.status.PENDING,
.status.PROCESSING {
  color: #fa8c16;
  background: #fff7e6;
}

.row {
  color: #595959;
  font-size: 24rpx;
  margin-top: 8rpx;
}

.bottom {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 16rpx;
}

.amount {
  color: #fa541c;
  font-size: 32rpx;
  font-weight: 700;
}

.time {
  color: #8c8c8c;
  font-size: 22rpx;
}

.empty {
  text-align: center;
  color: #8c8c8c;
  padding: 80rpx 0;
}
</style>
