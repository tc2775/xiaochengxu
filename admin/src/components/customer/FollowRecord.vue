<template>
  <el-card shadow="never" class="follow-card" :body-style="{ padding: '8px 20px 16px' }">
    <template #header>
      <div class="panel-header">
        <span class="panel-title">跟进记录</span>
        <span class="panel-subtitle">共 {{ records.length }} 条</span>
      </div>
    </template>

    <el-empty v-if="!records.length" description="暂无跟进记录" :image-size="72" />
    <el-timeline v-else class="follow-timeline">
      <el-timeline-item
        v-for="item in records"
        :key="item.id"
        :timestamp="formatDateTime(item.createdAt || item.time)"
        placement="top"
        type="primary"
      >
        <div>{{ item.content }}</div>
        <div v-if="item.operator" class="operator">操作人：{{ item.operator }}</div>
      </el-timeline-item>
    </el-timeline>
  </el-card>
</template>

<script setup lang="ts">
import { formatDateTime, type FollowItem } from './constants'

defineProps<{
  records: FollowItem[]
}>()
</script>

<style scoped>
.follow-card {
  border: none;
  border-radius: 10px;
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

.follow-timeline {
  padding-top: 8px;
}

.follow-timeline :deep(.el-timeline-item__content) {
  color: #262626;
  font-size: 14px;
}

.operator {
  margin-top: 4px;
  color: #8c8c8c;
  font-size: 12px;
}
</style>
