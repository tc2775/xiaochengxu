<template>
  <el-card shadow="never" class="panel-card" :body-style="{ padding: '20px' }">
    <template #header>
      <div class="panel-header">
        <span class="panel-title">客户来源分析</span>
        <span class="panel-subtitle">渠道占比</span>
      </div>
    </template>
    <v-chart class="chart" :option="option" autoresize />
  </el-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { PieChart } from 'echarts/charts'
import { TooltipComponent, LegendComponent } from 'echarts/components'
import VChart from 'vue-echarts'

use([CanvasRenderer, PieChart, TooltipComponent, LegendComponent])

const props = defineProps<{
  sources: Array<{ name: string; value: number }>
}>()

const option = computed(() => ({
  color: ['#1677ff', '#13c2c2', '#722ed1', '#faad14'],
  tooltip: {
    trigger: 'item',
    formatter: '{b}：{c}%',
  },
  legend: {
    bottom: 0,
    icon: 'circle',
    itemWidth: 8,
    itemHeight: 8,
    textStyle: { color: '#595959' },
  },
  series: [
    {
      name: '客户来源',
      type: 'pie',
      radius: ['48%', '72%'],
      center: ['50%', '45%'],
      avoidLabelOverlap: true,
      itemStyle: {
        borderRadius: 6,
        borderColor: '#fff',
        borderWidth: 2,
      },
      label: {
        formatter: '{b}\n{c}%',
        color: '#595959',
        fontSize: 12,
      },
      data: props.sources,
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
  height: 300px;
  width: 100%;
}
</style>
