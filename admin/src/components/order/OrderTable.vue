<template>
  <el-card shadow="never" class="table-card" :body-style="{ padding: '12px 20px 20px' }">
    <el-table :data="data" stripe border style="width: 100%" v-loading="loading" empty-text="暂无订单数据">
      <el-table-column prop="orderNo" label="订单编号" min-width="140" fixed />
      <el-table-column prop="customerName" label="客户" min-width="100" />
      <el-table-column prop="productName" label="商品" min-width="140" show-overflow-tooltip />
      <el-table-column prop="amount" label="金额" min-width="110" align="right">
        <template #default="{ row }">
          <span class="amount">¥{{ Number(row.amount).toLocaleString() }}</span>
        </template>
      </el-table-column>
      <el-table-column label="状态" min-width="100" align="center">
        <template #default="{ row }">
          <el-tag :type="statusTag(row.status)" effect="light">{{ statusLabel(row.status) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="salesName" label="销售负责人" min-width="110" />
      <el-table-column label="创建时间" min-width="160">
        <template #default="{ row }">{{ formatDateTime(row.createdAt) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="220" fixed="right" align="center">
        <template #default="{ row }">
          <el-button type="primary" link @click="$emit('view', row)">查看详情</el-button>
          <el-button type="warning" link @click="$emit('changeStatus', row)">修改状态</el-button>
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
  statusLabel,
  type OrderListItem,
  type OrderStatus,
} from './constants'

defineProps<{
  data: OrderListItem[]
  total: number
  page: number
  pageSize: number
  loading?: boolean
}>()

defineEmits<{
  view: [row: OrderListItem]
  changeStatus: [row: OrderListItem]
  remove: [row: OrderListItem]
  'update:page': [page: number]
  'update:pageSize': [size: number]
}>()

function statusTag(status: OrderStatus) {
  if (status === 'COMPLETED') return 'success'
  if (status === 'PROCESSING') return 'primary'
  if (status === 'PENDING') return 'warning'
  if (status === 'REFUND') return 'danger'
  return 'info'
}
</script>

<style scoped>
.table-card {
  border: none;
  border-radius: 10px;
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
