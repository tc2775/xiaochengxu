<template>
  <el-card shadow="never" class="panel-card" :body-style="{ padding: '12px 20px 20px' }">
    <template #header>
      <div class="panel-header">
        <span class="panel-title">销售排行榜</span>
        <span class="panel-subtitle">按成交金额 TOP5</span>
      </div>
    </template>

    <el-table :data="list" stripe class="rank-table" style="width: 100%">
      <el-table-column prop="rank" label="排名" width="80" align="center">
        <template #default="{ row }">
          <span class="rank-badge" :class="`rank-${row.rank}`">{{ row.rank }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="name" label="销售人员" min-width="120" />
      <el-table-column prop="customerCount" label="客户数量" min-width="100" align="right" />
      <el-table-column prop="orderCount" label="订单数量" min-width="100" align="right" />
      <el-table-column prop="amount" label="成交金额" min-width="130" align="right">
        <template #default="{ row }">
          ¥{{ Number(row.amount).toLocaleString() }}
        </template>
      </el-table-column>
    </el-table>
  </el-card>
</template>

<script setup lang="ts">
import type { RankingItem } from './constants'

defineProps<{
  list: RankingItem[]
}>()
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

.rank-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #f0f0f0;
  color: #595959;
  font-size: 12px;
  font-weight: 600;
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

.rank-table :deep(.el-table__header th) {
  background: #fafafa;
  color: #595959;
  font-weight: 600;
}
</style>
