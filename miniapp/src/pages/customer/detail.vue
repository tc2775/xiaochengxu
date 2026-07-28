<template>
  <view class="page" v-if="detail">
    <view class="hero card">
      <view class="avatar">{{ detail.name.slice(0, 1) }}</view>
      <view class="info">
        <view class="name">{{ detail.name }}</view>
        <view class="meta">{{ detail.phone }}</view>
        <view class="tags">
          <text class="tag">{{ statusText(detail.status) }}</text>
          <text class="tag">{{ detail.level }}级</text>
          <text class="tag">{{ sourceText(detail.source) }}</text>
        </view>
      </view>
    </view>

    <view class="card stats">
      <view class="stat">
        <text class="label">关联订单</text>
        <text class="value">{{ detail.orderCount }}</text>
      </view>
      <view class="stat">
        <text class="label">成交金额</text>
        <text class="value">{{ formatMoney(detail.dealAmount) }}</text>
      </view>
    </view>

    <view class="card">
      <view class="section-title">跟进记录</view>
      <view v-if="detail.followRecords?.length" class="timeline">
        <view v-for="item in detail.followRecords" :key="item.id" class="follow-item">
          <view class="content">{{ item.content }}</view>
          <view class="meta">{{ item.operator }} · {{ formatDateTime(item.createdAt) }}</view>
        </view>
      </view>
      <view v-else class="empty">暂无跟进</view>
    </view>

    <view class="follow-box card">
      <textarea
        v-model="followContent"
        class="textarea"
        maxlength="500"
        placeholder="填写本次跟进内容..."
      />
      <button class="submit" :loading="submitting" @click="submitFollow">添加跟进</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { addCustomerFollow, getCustomerDetail, type CustomerDetail } from '@/api/customer'
import { useUserStore } from '@/store/user'
import {
  CUSTOMER_SOURCE,
  CUSTOMER_STATUS,
  formatDateTime,
  formatMoney,
} from '@/utils/format'

const userStore = useUserStore()
const detail = ref<CustomerDetail | null>(null)
const customerId = ref(0)
const followContent = ref('')
const submitting = ref(false)

function statusText(status: string) {
  return CUSTOMER_STATUS[status] || status
}

function sourceText(source: string) {
  return CUSTOMER_SOURCE[source] || source
}

async function loadDetail() {
  userStore.hydrate()
  if (!userStore.isLogin) {
    uni.reLaunch({ url: '/pages/login/login' })
    return
  }
  detail.value = await getCustomerDetail(customerId.value)
}

async function submitFollow() {
  if (!followContent.value.trim()) {
    uni.showToast({ title: '请输入跟进内容', icon: 'none' })
    return
  }
  submitting.value = true
  try {
    await addCustomerFollow(customerId.value, followContent.value.trim())
    followContent.value = ''
    uni.showToast({ title: '已添加', icon: 'success' })
    await loadDetail()
  } finally {
    submitting.value = false
  }
}

onLoad((query) => {
  customerId.value = Number(query?.id || 0)
  if (!customerId.value) {
    uni.showToast({ title: '客户不存在', icon: 'none' })
    return
  }
  void loadDetail()
})
</script>

<style scoped lang="scss">
.page {
  min-height: 100vh;
  padding: 24rpx;
  padding-bottom: 60rpx;
}

.card {
  background: #fff;
  border-radius: 20rpx;
  padding: 28rpx;
  margin-bottom: 20rpx;
}

.hero {
  display: flex;
  gap: 20rpx;
  align-items: center;
}

.avatar {
  width: 96rpx;
  height: 96rpx;
  border-radius: 50%;
  background: #1677ff;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36rpx;
  font-weight: 700;
}

.name {
  font-size: 34rpx;
  font-weight: 700;
}

.meta {
  margin-top: 8rpx;
  color: #8c8c8c;
  font-size: 24rpx;
}

.tags {
  display: flex;
  gap: 10rpx;
  margin-top: 12rpx;
  flex-wrap: wrap;
}

.tag {
  font-size: 20rpx;
  color: #1677ff;
  background: #e6f4ff;
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
}

.stats {
  display: flex;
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
  font-size: 32rpx;
  font-weight: 700;
}

.section-title {
  font-size: 30rpx;
  font-weight: 700;
  margin-bottom: 16rpx;
}

.follow-item {
  padding: 18rpx 0;
  border-bottom: 1px solid #f0f0f0;
}

.follow-item:last-child {
  border-bottom: none;
}

.content {
  font-size: 26rpx;
  line-height: 1.5;
}

.textarea {
  width: 100%;
  min-height: 160rpx;
  background: #f5f6f8;
  border-radius: 16rpx;
  padding: 20rpx;
  font-size: 26rpx;
}

.submit {
  margin-top: 20rpx;
  background: #1677ff;
  color: #fff;
  border-radius: 44rpx;
  font-size: 28rpx;
  border: none;
}

.submit::after {
  border: none;
}

.empty {
  text-align: center;
  color: #8c8c8c;
  padding: 24rpx 0;
}
</style>
