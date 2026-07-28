<template>
  <el-card shadow="never" class="panel-card" :body-style="{ padding: '20px' }">
    <template #header>
      <div class="panel-header">
        <span class="panel-title">业绩趋势</span>
        <span class="panel-subtitle">最近 7 天成交金额</span>
      </div>
    </template>
    <v-chart class="chart" :option="option" autoresize />
  </el-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import VChart from 'vue-echarts'
import { TREND_DAYS } from './constants'

use([CanvasRenderer, LineChart, GridComponent, TooltipComponent])

const props = defineProps<{
  amounts: number[]
  days?: string[]
}>()

const option = computed(() => ({
  color: ['#1677ff'],
  tooltip: {
    trigger: 'axis',
    formatter: (params: Array<{ axisValue: string; data: number }>) => {
      const item = params[0]
      return `${item.axisValue}<br/>成交金额：¥${item.data.toLocaleString()}`
    },
  },
  grid: {
    left: 48,
    right: 24,
    top: 24,
    bottom: 32,
  },
  xAxis: {
    type: 'category',
    boundaryGap: false,
    data: props.days || TREND_DAYS,
    axisLine: { lineStyle: { color: '#e8e8e8' } },
    axisLabel: { color: '#8c8c8c' },
  },
  yAxis: {
    type: 'value',
    axisLabel: {
      color: '#8c8c8c',
      formatter: (value: number) => `${(value / 1000).toFixed(0)}k`,
    },
    splitLine: { lineStyle: { color: '#f0f0f0', type: 'dashed' } },
  },
  series: [
    {
      name: '成交金额',
      type: 'line',
      smooth: true,
      symbol: 'circle',
      symbolSize: 8,
      lineStyle: { width: 3 },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(22, 119, 255, 0.28)' },
            { offset: 1, color: 'rgba(22, 119, 255, 0.02)' },
          ],
        },
      },
      data: props.amounts,
    },
  ],
}))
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

.chart {
  height: 280px;
  width: 100%;
}
</style>
