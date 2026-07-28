<template>
  <div class="overview-grid">
    <el-card
      v-for="item in metrics"
      :key="item.key"
      shadow="hover"
      class="metric-card"
      :body-style="{ padding: '18px 20px' }"
    >
      <div class="metric-body">
        <div>
          <div class="metric-label">{{ item.label }}</div>
          <div class="metric-value">{{ item.value }}</div>
          <div class="metric-trend" :class="item.trendType">较上月 {{ item.trend }}</div>
        </div>
        <div class="metric-dot" :style="{ background: item.color }" />
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import type { OverviewMetric } from './mock'

defineProps<{
  metrics: OverviewMetric[]
}>()
</script>

<style scoped>
.overview-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 16px;
}

.metric-card {
  border: none;
  border-radius: 10px;
}

.metric-body {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.metric-label {
  color: #8c8c8c;
  font-size: 13px;
  margin-bottom: 8px;
}

.metric-value {
  font-size: 22px;
  font-weight: 700;
  color: #1f2a37;
  margin-bottom: 8px;
}

.metric-trend {
  font-size: 12px;
  color: #8c8c8c;
}

.metric-trend.up {
  color: #52c41a;
}

.metric-trend.down {
  color: #ff4d4f;
}

.metric-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  margin-top: 6px;
  flex-shrink: 0;
}

@media (max-width: 1400px) {
  .overview-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .overview-grid {
    grid-template-columns: 1fr;
  }
}
</style>
