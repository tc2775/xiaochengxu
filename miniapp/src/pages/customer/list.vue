<template>
  <view class="page">
    <view class="search-bar">
      <input
        v-model="keyword"
        class="search-input"
        placeholder="搜索客户姓名/手机号"
        confirm-type="search"
        @confirm="reload"
      />
      <view class="search-btn" @click="reload">搜索</view>
    </view>

    <view v-if="list.length" class="list">
      <view
        v-for="item in list"
        :key="item.id"
        class="card"
        @click="goDetail(item.id)"
      >
        <view class="row">
          <view class="avatar">{{ item.name.slice(0, 1) }}</view>
          <view class="main">
            <view class="name-row">
              <text class="name">{{ item.name }}</text>
              <text class="tag">{{ statusText(item.status) }}</text>
            </view>
            <view class="meta">{{ item.phone }}</view>
            <view class="meta">来源 {{ sourceText(item.source) }} · {{ item.level }}级</view>
          </view>
        </view>
      </view>
    </view>
    <view v-else class="empty">{{ loading ? '加载中...' : '暂无客户' }}</view>

    <view v-if="hasMore" class="more" @click="loadMore">加载更多</view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { getCustomerList, type CustomerItem } from '@/api/customer'
import { useUserStore } from '@/store/user'
import { CUSTOMER_SOURCE, CUSTOMER_STATUS } from '@/utils/format'

const userStore = useUserStore()
const keyword = ref('')
const list = ref<CustomerItem[]>([])
const page = ref(1)
const total = ref(0)
const loading = ref(false)
const hasMore = ref(false)

function statusText(status: string) {
  return CUSTOMER_STATUS[status] || status
}

function sourceText(source: string) {
  return CUSTOMER_SOURCE[source] || source
}

function ensureLogin() {
  userStore.hydrate()
  if (!userStore.isLogin) {
    uni.reLaunch({ url: '/pages/login/login' })
    return false
  }
  return true
}

async function fetchList(reset = false) {
  if (!ensureLogin()) return
  if (loading.value) return
  loading.value = true
  try {
    if (reset) page.value = 1
    const res = await getCustomerList({
      page: page.value,
      pageSize: 10,
      keyword: keyword.value || undefined,
    })
    list.value = reset ? res.list : [...list.value, ...res.list]
    total.value = res.total
    hasMore.value = list.value.length < total.value
  } finally {
    loading.value = false
  }
}

function reload() {
  void fetchList(true)
}

function loadMore() {
  page.value += 1
  void fetchList(false)
}

function goDetail(id: number) {
  uni.navigateTo({ url: `/pages/customer/detail?id=${id}` })
}

onShow(() => {
  void fetchList(true)
})
</script>

<style scoped lang="scss">
.page {
  min-height: 100vh;
  padding: 24rpx;
}

.search-bar {
  display: flex;
  gap: 16rpx;
  margin-bottom: 20rpx;
}

.search-input {
  flex: 1;
  height: 72rpx;
  background: #fff;
  border-radius: 36rpx;
  padding: 0 28rpx;
  font-size: 26rpx;
}

.search-btn {
  width: 120rpx;
  height: 72rpx;
  border-radius: 36rpx;
  background: #1677ff;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26rpx;
}

.card {
  background: #fff;
  border-radius: 20rpx;
  padding: 28rpx;
  margin-bottom: 16rpx;
}

.row {
  display: flex;
  gap: 20rpx;
}

.avatar {
  width: 80rpx;
  height: 80rpx;
  border-radius: 50%;
  background: #e6f4ff;
  color: #1677ff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 30rpx;
}

.main {
  flex: 1;
}

.name-row {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.name {
  font-size: 30rpx;
  font-weight: 700;
}

.tag {
  font-size: 20rpx;
  color: #1677ff;
  background: #e6f4ff;
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
}

.meta {
  margin-top: 8rpx;
  color: #8c8c8c;
  font-size: 22rpx;
}

.empty,
.more {
  text-align: center;
  color: #8c8c8c;
  padding: 40rpx 0;
  font-size: 24rpx;
}
</style>
