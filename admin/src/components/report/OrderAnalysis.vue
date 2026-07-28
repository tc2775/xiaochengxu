<template>
  <div class="analysis-block">
    <div class="section-title">订单分析</div>
    <el-row :gutter="16">
      <el-col :xs="24" :lg="14">
        <el-card shadow="never" class="panel-card">
          <template #header>
            <div class="panel-header">
              <span class="panel-title">订单趋势</span>
              <span class="panel-subtitle">最近 7 天订单量</span>
            </div>
          </template>
          <v-chart class="chart" :option="trendOption" autoresize />
        </el-card>
      </el-col>
      <el-col :xs="24" :lg="10">
        <el-card shadow="never" class="panel-card">
          <template #header>
            <div class="panel-header">
              <span class="panel-title">订单状态分布</span>
              <span class="panel-subtitle">完成 / 处理 / 退款 / 取消</span>
            </div>
          </template>
          <v-chart class="chart" :option="statusOption" autoresize />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart, PieChart } from 'echarts/charts'
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
} from 'echarts/components'
import VChart from 'vue-echarts'
import type { NameValueItem } from './mock'

use([
  CanvasRenderer,
  LineChart,
  PieChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
])

const props = defineProps<{
  trendDays: string[]
  trendValues: number[]
  statusData: NameValueItem[]
}>()

const trendOption = computed(() => ({
  color: ['#722ed1'],
  tooltip: { trigger: 'axis' },
  grid: { left: 40, right: 20, top: 24, bottom: 32 },
  xAxis: {
    type: 'category',
    boundaryGap: false,
    data: props.trendDays,
    axisLabel: { color: '#8c8c8c' },
    axisLine: { lineStyle: { color: '#e8e8e8' } },
  },
  yAxis: {
    type: 'value',
    axisLabel: { color: '#8c8c8c' },
    splitLine: { lineStyle: { color: '#f0f0f0', type: 'dashed' } },
  },
  series: [
    {
      type: 'line',
      smooth: true,
      symbol: 'circle',
      symbolSize: 7,
      areaStyle: {
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(114,46,209,0.25)' },
            { offset: 1, color: 'rgba(114,46,209,0.02)' },
          ],
        },
      },
      data: props.trendValues,
    },
  ],
}))

const statusOption = computed(() => ({
  color: ['#52c41a', '#1677ff', '#f5222d', '#8c8c8c'],
  tooltip: { trigger: 'item', formatter: '{b}：{c}%' },
  legend: {
    bottom: 0,
    icon: 'circle',
    itemWidth: 8,
    itemHeight: 8,
  },
  series: [
    {
      type: 'pie',
      radius: ['42%', '68%'],
      center: ['50%', '45%'],
      label: { formatter: '{b}\n{c}%' },
      data: props.statusData,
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
  height: 300px;
  width: 100%;
}
</style>
