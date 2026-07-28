<template>
  <el-card shadow="never" class="panel-card" :body-style="{ padding: '8px 8px 12px' }">
    <template #header>
      <div class="panel-header">
        <span class="panel-title">近期动态</span>
        <span class="panel-subtitle">实时业务动态</span>
      </div>
    </template>

    <el-empty v-if="!list.length" description="暂无业务动态" :image-size="72" />
    <el-timeline v-else class="activity-list">
      <el-timeline-item
        v-for="item in list"
        :key="item.id"
        :timestamp="item.time"
        placement="top"
        :type="timelineType(item.type)"
      >
        {{ item.content }}
      </el-timeline-item>
    </el-timeline>
  </el-card>
</template>

<script setup lang="ts">
import type { ActivityItem } from './constants'

defineProps<{
  list: ActivityItem[]
}>()

function timelineType(type: ActivityItem['type']): 'primary' | 'success' | 'warning' {
  if (type === 'order') return 'success'
  if (type === 'follow') return 'warning'
  return 'primary'
}
</script>

<style scoped>
.panel-card {
  border: none;
  border-radius: 10px;
  height: 100%;
}

.panel-header {
  display: flex;
  align-items: baseline;
  gap: 12px;
}

.panel-title {
  font-size: 16px;
  font-weight: 600;
  color: #1f2a37;
}

.panel-subtitle {
  font-size: 12px;
  color: #8c8c8c;
}

.activity-list {
  padding: 8px 12px 0;
  max-height: 360px;
  overflow-y: auto;
}

.activity-list :deep(.el-timeline-item__content) {
  color: #262626;
  font-size: 14px;
}

.activity-list :deep(.el-timeline-item__timestamp) {
  color: #8c8c8c;
}
</style>
