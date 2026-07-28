<template>
  <div class="analysis-block">
    <div class="section-title">销售分析</div>
    <el-card shadow="never" class="panel-card">
      <template #header>
        <div class="panel-header">
          <span class="panel-title">销售排行</span>
          <span class="panel-subtitle">Top 10 销售人员成交金额</span>
        </div>
      </template>
      <v-chart class="chart" :option="option" autoresize />
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { BarChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import VChart from 'vue-echarts'
import type { NameValueItem } from './mock'

use([CanvasRenderer, BarChart, GridComponent, TooltipComponent])

const props = defineProps<{
  ranking: NameValueItem[]
}>()

const option = computed(() => ({
  color: ['#1677ff'],
  tooltip: {
    trigger: 'axis',
    axisPointer: { type: 'shadow' },
    formatter: (params: Array<{ name: string; data: number }>) => {
      const item = params[0]
      return `${item.name}<br/>成交金额：¥${item.data.toLocaleString()}`
    },
  },
  grid: { left: 72, right: 32, top: 20, bottom: 32 },
  xAxis: {
    type: 'value',
    axisLabel: {
      color: '#8c8c8c',
      formatter: (value: number) => `${(value / 10000).toFixed(0)}万`,
    },
    splitLine: { lineStyle: { color: '#f0f0f0', type: 'dashed' } },
  },
  yAxis: {
    type: 'category',
    data: props.ranking.map((item) => item.name).reverse(),
    axisLabel: { color: '#595959' },
    axisLine: { show: false },
    axisTick: { show: false },
  },
  series: [
    {
      type: 'bar',
      barWidth: 16,
      itemStyle: { borderRadius: [0, 8, 8, 0] },
      data: props.ranking.map((item) => item.value).reverse(),
    },
  ],
}))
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

.panel-header {
  display: flex;
  align-items: baseline;
  gap: 12px;
}

.panel-title {
  font-size: 15px;
  font-weight: 600;
  color: #1f2a37;
}

.panel-subtitle {
  font-size: 12px;
  color: #8c8c8c;
}

.chart {
  height: 420px;
  width: 100%;
}
</style>
