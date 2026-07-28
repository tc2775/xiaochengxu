<template>
  <div class="report-page">
    <div class="page-header">
      <div>
        <h2>数据分析中心</h2>
        <p>经营概览、客户 / 订单 / 销售分析与商品排行一站式洞察</p>
      </div>
      <div class="header-meta">统计周期：近 30 天 · Mock 数据</div>
    </div>

    <OverviewCards :metrics="overviewMetrics" />

    <CustomerAnalysis
      :growth-days="customerGrowthDays"
      :growth-values="customerGrowthValues"
      :sources="customerSources"
      :levels="customerLevels"
    />

    <OrderAnalysis
      :trend-days="orderTrendDays"
      :trend-values="orderTrendValues"
      :status-data="orderStatusDistribution"
    />

    <SalesAnalysis :ranking="salesRanking" />

    <ProductRanking :list="productRanking" />
  </div>
</template>

<script setup lang="ts">
import OverviewCards from '@/components/report/OverviewCards.vue'
import CustomerAnalysis from '@/components/report/CustomerAnalysis.vue'
import OrderAnalysis from '@/components/report/OrderAnalysis.vue'
import SalesAnalysis from '@/components/report/SalesAnalysis.vue'
import ProductRanking from '@/components/report/ProductRanking.vue'
import {
  overviewMetrics,
  customerGrowthDays,
  customerGrowthValues,
  customerSources,
  customerLevels,
  orderTrendDays,
  orderTrendValues,
  orderStatusDistribution,
  salesRanking,
  productRanking,
} from '@/components/report/mock'
</script>

<style scoped>
.report-page {
  display: flex;
  flex-direction: column;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 16px;
}

.page-header h2 {
  font-size: 20px;
  color: #1f2a37;
  margin-bottom: 4px;
}

.page-header p {
  color: #8c8c8c;
  font-size: 13px;
}

.header-meta {
  color: #8c8c8c;
  font-size: 13px;
  background: #fff;
  border-radius: 8px;
  padding: 8px 12px;
}
</style>
