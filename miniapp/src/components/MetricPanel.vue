<template>
  <view class="metric-grid">
    <view v-for="item in items" :key="item.label" class="metric-card">
      <text class="metric-label">{{ item.label }}</text>
      <text class="metric-value">{{ item.value }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
defineProps<{
  items: Array<{ label: string; value: string }>
}>()
</script>

<style scoped lang="scss">
.metric-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20rpx;
}

.metric-card {
  background: rgba(255, 255, 255, 0.16);
  border-radius: 20rpx;
  padding: 24rpx;
}

.metric-label {
  display: block;
  color: rgba(255, 255, 255, 0.85);
  font-size: 24rpx;
  margin-bottom: 12rpx;
}

.metric-value {
  display: block;
  color: #fff;
  font-size: 36rpx;
  font-weight: 700;
}
</style>
