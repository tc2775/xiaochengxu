<template>
  <div class="analysis-block">
    <div class="section-title">客户分析</div>
    <el-row :gutter="16">
      <el-col :xs="24" :lg="14">
        <el-card shadow="never" class="panel-card">
          <template #header>
            <div class="panel-header">
              <span class="panel-title">客户增长趋势</span>
              <span class="panel-subtitle">最近 30 天新增客户</span>
            </div>
          </template>
          <v-chart class="chart tall" :option="growthOption" autoresize />
        </el-card>
      </el-col>
      <el-col :xs="24" :lg="10">
        <el-card shadow="never" class="panel-card">
          <template #header>
            <div class="panel-header">
              <span class="panel-title">客户来源分析</span>
              <span class="panel-subtitle">渠道占比</span>
            </div>
          </template>
          <v-chart class="chart tall" :option="sourceOption" autoresize />
        </el-card>
      </el-col>
      <el-col :span="24">
        <el-card shadow="never" class="panel-card">
          <template #header>
            <div class="panel-header">
              <span class="panel-title">客户等级分布</span>
              <span class="panel-subtitle">A / B / C 级客户数量</span>
            </div>
          </template>
          <v-chart class="chart" :option="levelOption" autoresize />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart, PieChart, BarChart } from 'echarts/charts'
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
  BarChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
])

const props = defineProps<{
  growthDays: string[]
  growthValues: number[]
  sources: NameValueItem[]
  levels: NameValueItem[]
}>()

const growthOption = computed(() => ({
  color: ['#1677ff'],
  tooltip: { trigger: 'axis' },
  grid: { left: 40, right: 20, top: 24, bottom: 36 },
  xAxis: {
    type: 'category',
    boundaryGap: false,
    data: props.growthDays,
    axisLabel: { color: '#8c8c8c', interval: 4 },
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
      symbol: 'none',
      areaStyle: {
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(22,119,255,0.25)' },
            { offset: 1, color: 'rgba(22,119,255,0.02)' },
          ],
        },
      },
      data: props.growthValues,
    },
  ],
}))

const sourceOption = computed(() => ({
  color: ['#1677ff', '#13c2c2', '#722ed1', '#faad14'],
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
      data: props.sources,
    },
  ],
}))

const levelOption = computed(() => ({
  color: ['#1677ff'],
  tooltip: { trigger: 'axis' },
  grid: { left: 48, right: 24, top: 24, bottom: 32 },
  xAxis: {
    type: 'category',
    data: props.levels.map((item) => item.name),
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
      type: 'bar',
      barWidth: 42,
      itemStyle: { borderRadius: [6, 6, 0, 0] },
      data: props.levels.map((item) => item.value),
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
  height: 260px;
  width: 100%;
}

.chart.tall {
  height: 300px;
}
</style>
