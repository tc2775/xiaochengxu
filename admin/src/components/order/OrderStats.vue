<template>
  <el-row :gutter="16" class="stats-row">
    <el-col v-for="item in cards" :key="item.key" :xs="24" :sm="12" :lg="6">
      <el-card shadow="hover" class="stat-card" :body-style="{ padding: '18px 20px' }">
        <div class="stat-body">
          <div>
            <div class="stat-label">{{ item.label }}</div>
            <div class="stat-value">{{ item.value }}</div>
          </div>
          <div class="stat-icon" :style="{ background: item.color }">
            <el-icon :size="20"><component :is="item.icon" /></el-icon>
          </div>
        </div>
      </el-card>
    </el-col>
  </el-row>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Document, Money, Clock, RefreshLeft } from '@element-plus/icons-vue'

const props = defineProps<{
  total: number
  amount: number
  pending: number
  refund: number
}>()

const cards = computed(() => [
  {
    key: 'total',
    label: '订单总数',
    value: props.total.toLocaleString(),
    color: '#1677ff',
    icon: Document,
  },
  {
    key: 'amount',
    label: '成交金额',
    value: `¥${props.amount.toLocaleString()}`,
    color: '#fa8c16',
    icon: Money,
  },
  {
    key: 'pending',
    label: '待处理订单',
    value: props.pending.toLocaleString(),
    color: '#722ed1',
    icon: Clock,
  },
  {
    key: 'refund',
    label: '退款订单',
    value: props.refund.toLocaleString(),
    color: '#f5222d',
    icon: RefreshLeft,
  },
])
</script>

<style scoped>
.stats-row {
  margin-bottom: 8px;
}

.stat-card {
  border: none;
  border-radius: 10px;
  margin-bottom: 16px;
}

.stat-body {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.stat-label {
  color: #8c8c8c;
  font-size: 13px;
  margin-bottom: 8px;
}

.stat-value {
  font-size: 24px;
  font-weight: 700;
  color: #1f2a37;
}

.stat-icon {
  width: 42px;
  height: 42px;
  border-radius: 10px;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
