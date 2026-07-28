<template>
  <el-card shadow="never" class="table-card" :body-style="{ padding: '12px 20px 20px' }">
    <el-table :data="data" stripe border style="width: 100%" v-loading="loading" empty-text="暂无客户数据">
      <el-table-column prop="name" label="客户名称" min-width="110" fixed />
      <el-table-column prop="phone" label="手机号" min-width="130" />
      <el-table-column label="来源" min-width="100">
        <template #default="{ row }">{{ sourceLabel(row.source) }}</template>
      </el-table-column>
      <el-table-column label="客户等级" min-width="100" align="center">
        <template #default="{ row }">
          <el-tag :type="levelTag(row.level)" effect="light">{{ levelLabel(row.level) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="owner" label="负责人" min-width="100" />
      <el-table-column label="状态" min-width="100" align="center">
        <template #default="{ row }">
          <el-tag :type="statusTag(row.status)" effect="plain">{{ statusLabel(row.status) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="最后跟进时间" min-width="150">
        <template #default="{ row }">{{ formatDateTime(row.lastFollowTime) }}</template>
      </el-table-column>
      <el-table-column label="创建时间" min-width="150">
        <template #default="{ row }">{{ formatDateTime(row.createdAt) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="180" fixed="right" align="center">
        <template #default="{ row }">
          <el-button type="primary" link @click="$emit('view', row)">查看</el-button>
          <el-button type="primary" link @click="$emit('edit', row)">编辑</el-button>
          <el-button type="danger" link @click="$emit('remove', row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <div class="table-footer">
      <span class="total">共 {{ total }} 条</span>
      <el-pagination
        background
        layout="prev, pager, next, sizes"
        :total="total"
        :page-size="pageSize"
        :current-page="page"
        :page-sizes="[10, 20, 50]"
        @current-change="$emit('update:page', $event)"
        @size-change="$emit('update:pageSize', $event)"
      />
    </div>
  </el-card>
</template>

<script setup lang="ts">
import {
  formatDateTime,
  levelLabel,
  sourceLabel,
  statusLabel,
  type CustomerLevel,
  type CustomerListItem,
  type CustomerStatus,
} from './constants'

defineProps<{
  data: CustomerListItem[]
  total: number
  page: number
  pageSize: number
  loading?: boolean
}>()

defineEmits<{
  view: [row: CustomerListItem]
  edit: [row: CustomerListItem]
  remove: [row: CustomerListItem]
  'update:page': [page: number]
  'update:pageSize': [size: number]
}>()

function levelTag(level: CustomerLevel) {
  if (level === 'A') return 'danger'
  if (level === 'B') return 'warning'
  return 'success'
}

function statusTag(status: CustomerStatus) {
  if (status === 'DEAL') return 'success'
  if (status === 'FOLLOWING') return 'primary'
  if (status === 'LOST') return 'info'
  return 'warning'
}
</script>

<style scoped>
.table-card {
  border: none;
  border-radius: 10px;
}

.table-footer {
  margin-top: 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.total {
  color: #8c8c8c;
  font-size: 13px;
}
</style>
