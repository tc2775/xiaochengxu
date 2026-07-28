<template>
  <el-card shadow="never" class="table-card" :body-style="{ padding: '12px 20px 20px' }">
    <el-table :data="data" stripe border style="width: 100%" v-loading="loading" empty-text="暂无销售人员">
      <el-table-column label="排名" width="80" align="center">
        <template #default="{ $index }">
          <span class="rank-badge" :class="rankClass(pageStart + $index + 1)">
            {{ pageStart + $index + 1 }}
          </span>
        </template>
      </el-table-column>
      <el-table-column label="销售人员" min-width="160">
        <template #default="{ row }">
          <div class="person-cell">
            <el-avatar :size="32" class="avatar">{{ row.avatar }}</el-avatar>
            <div>
              <div class="name">{{ row.name }}</div>
              <div class="phone">{{ row.phone || row.username }}</div>
            </div>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="department" label="部门" min-width="120" />
      <el-table-column prop="customerCount" label="客户数量" min-width="100" align="right" />
      <el-table-column prop="orderCount" label="订单数量" min-width="100" align="right" />
      <el-table-column prop="salesAmount" label="成交金额" min-width="130" align="right">
        <template #default="{ row }">
          <span class="amount">¥{{ Number(row.salesAmount).toLocaleString() }}</span>
        </template>
      </el-table-column>
      <el-table-column label="状态" min-width="90" align="center">
        <template #default="{ row }">
          <el-tag :type="statusTag(row.status)" effect="light">{{ statusLabel(row.status) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="200" fixed="right" align="center">
        <template #default="{ row }">
          <el-button type="primary" link @click="$emit('view', row)">查看详情</el-button>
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
        :page-sizes="[10, 20]"
        @current-change="$emit('update:page', $event)"
        @size-change="$emit('update:pageSize', $event)"
      />
    </div>
  </el-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { statusLabel, type SalesListItem, type SalesStatus } from './constants'

const props = defineProps<{
  data: SalesListItem[]
  total: number
  page: number
  pageSize: number
  loading?: boolean
}>()

defineEmits<{
  view: [row: SalesListItem]
  edit: [row: SalesListItem]
  remove: [row: SalesListItem]
  'update:page': [page: number]
  'update:pageSize': [size: number]
}>()

const pageStart = computed(() => (props.page - 1) * props.pageSize)

function rankClass(rank: number) {
  if (rank === 1) return 'rank-1'
  if (rank === 2) return 'rank-2'
  if (rank === 3) return 'rank-3'
  return ''
}

function statusTag(status: SalesStatus) {
  return status === 'ACTIVE' ? 'success' : 'info'
}
</script>

<style scoped>
.table-card {
  border: none;
  border-radius: 10px;
}

.rank-badge {
  display: inline-flex;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  align-items: center;
  justify-content: center;
  background: #f0f0f0;
  color: #595959;
  font-size: 12px;
  font-weight: 700;
}

.rank-1 {
  background: #fff1b8;
  color: #ad6800;
}

.rank-2 {
  background: #f0f0f0;
  color: #595959;
}

.rank-3 {
  background: #ffe7ba;
  color: #ad4e00;
}

.person-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.avatar {
  background: #1677ff;
  color: #fff;
  font-size: 13px;
}

.name {
  font-weight: 600;
  color: #1f2a37;
}

.phone {
  font-size: 12px;
  color: #8c8c8c;
}

.amount {
  color: #fa541c;
  font-weight: 600;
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
