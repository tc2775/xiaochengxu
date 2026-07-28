<template>
  <el-row :gutter="16" class="metric-row">
    <el-col
      v-for="item in metrics"
      :key="item.key"
      :xs="24"
      :sm="12"
      :md="8"
      :lg="metrics.length > 4 ? 4 : 6"
      :xl="metrics.length > 4 ? 4 : 6"
    >
      <el-card shadow="hover" class="metric-card" :body-style="{ padding: '20px' }">
        <div class="metric-body">
          <div class="metric-info">
            <div class="metric-label">{{ item.label }}</div>
            <div class="metric-value">{{ item.value }}</div>
            <div class="metric-trend" :class="item.trendType">
              较昨日 {{ item.trend }}
            </div>
          </div>
          <div class="metric-icon" :style="{ background: item.color }">
            <el-icon :size="22">
              <component :is="iconMap[item.icon]" />
            </el-icon>
          </div>
        </div>
      </el-card>
    </el-col>
  </el-row>
</template>

<script setup lang="ts">
import { User, UserFilled, Document, Money, CircleCheck } from '@element-plus/icons-vue'
import type { MetricItem } from './constants'

defineProps<{
  metrics: MetricItem[]
}>()

const iconMap = {
  user: User,
  plus: UserFilled,
  order: Document,
  done: CircleCheck,
  money: Money,
}
</script>

<style scoped>
.metric-row {
  margin-bottom: 16px;
}

.metric-card {
  border: none;
  border-radius: 10px;
  margin-bottom: 16px;
}

.metric-body {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.metric-label {
  color: #8c8c8c;
  font-size: 14px;
  margin-bottom: 10px;
}

.metric-value {
  font-size: 28px;
  font-weight: 700;
  color: #1f2a37;
  line-height: 1.2;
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

.metric-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  flex-shrink: 0;
}
</style>
