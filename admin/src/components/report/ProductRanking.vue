<template>
  <div class="analysis-block">
    <div class="section-title">商品排行</div>
    <el-card shadow="never" class="panel-card" :body-style="{ padding: '12px 20px 20px' }">
      <el-table :data="list" stripe border style="width: 100%">
        <el-table-column type="index" label="排名" width="80" align="center">
          <template #default="{ $index }">
            <span class="rank-badge" :class="rankClass($index + 1)">{{ $index + 1 }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="name" label="商品名称" min-width="180" />
        <el-table-column prop="salesCount" label="销售数量" min-width="110" align="right" />
        <el-table-column prop="salesAmount" label="销售金额" min-width="140" align="right">
          <template #default="{ row }">
            <span class="amount">¥{{ row.salesAmount.toLocaleString() }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="orderCount" label="订单数量" min-width="110" align="right" />
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import type { ProductRankItem } from './mock'

defineProps<{
  list: ProductRankItem[]
}>()

function rankClass(rank: number) {
  if (rank === 1) return 'rank-1'
  if (rank === 2) return 'rank-2'
  if (rank === 3) return 'rank-3'
  return ''
}
</script>

<style scoped>
.analysis-block {
  margin-bottom: 8px;
}

.section-title {
  font-size: 16px;
  font-weight: 700;
  color: #1f2a37;
  margin: 8px 0 12px;
}

.panel-card {
  border: none;
  border-radius: 10px;
  margin-bottom: 16px;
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

.amount {
  color: #fa541c;
  font-weight: 600;
}
</style>
