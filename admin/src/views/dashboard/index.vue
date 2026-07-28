<template>
  <div class="dashboard" v-loading="loading">
    <section class="welcome-panel">
      <div class="welcome-left">
        <h1>88BI8 CRM 数据中心</h1>
        <p>欢迎回来，{{ displayName }}。今日业务概览如下，助力高效经营决策。</p>
      </div>
      <div class="welcome-right">
        <div class="date-label">当前日期</div>
        <div class="date-value">{{ currentDate }}</div>
        <div class="admin-name">管理员：{{ displayName }}</div>
      </div>
    </section>

    <MetricCards :metrics="metrics" />

    <el-row :gutter="16" class="section-row">
      <el-col :xs="24" :lg="14">
        <SalesChart :days="trendDays" :amounts="trendAmounts" />
      </el-col>
      <el-col :xs="24" :lg="10">
        <SourceChart :sources="sources" />
      </el-col>
    </el-row>

    <el-row :gutter="16" class="section-row">
      <el-col :xs="24" :lg="14">
        <RankingTable :list="ranking" />
      </el-col>
      <el-col :xs="24" :lg="10">
        <RecentActivity :list="activities" />
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useUserStore } from '@/store/user'
import MetricCards from '@/components/dashboard/MetricCards.vue'
import SalesChart from '@/components/dashboard/SalesChart.vue'
import SourceChart from '@/components/dashboard/SourceChart.vue'
import RankingTable from '@/components/dashboard/RankingTable.vue'
import RecentActivity from '@/components/dashboard/RecentActivity.vue'
import {
  buildMetricCards,
  relativeTime,
  weekdayLabel,
  type ActivityItem,
  type MetricItem,
  type RankingItem,
  type SourceItem,
} from '@/components/dashboard/constants'
import {
  getCustomerSource,
  getOverview,
  getRanking,
  getSalesTrend,
} from '@/api/dashboard'
import { getCustomerList } from '@/api/customer'
import { getOrderList } from '@/api/order'

const userStore = useUserStore()
const displayName = computed(() => userStore.displayName || '管理员')
const loading = ref(false)

const metrics = ref<MetricItem[]>([])
const trendDays = ref<string[]>([])
const trendAmounts = ref<number[]>([])
const sources = ref<SourceItem[]>([])
const ranking = ref<RankingItem[]>([])
const activities = ref<ActivityItem[]>([])

const currentDate = computed(() => {
  const now = new Date()
  const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d} ${weekdays[now.getDay()]}`
})

async function loadActivities() {
  const [customers, orders] = await Promise.all([
    getCustomerList({ page: 1, pageSize: 5 }),
    getOrderList({ page: 1, pageSize: 5 }),
  ])

  type SortableActivity = ActivityItem & { sortAt: string }

  const customerItems: SortableActivity[] = customers.list.map((item) => ({
    id: `customer-${item.id}`,
    content: `新增客户「${item.name}」`,
    time: relativeTime(item.createdAt),
    type: 'customer',
    sortAt: item.createdAt,
  }))

  const orderItems: SortableActivity[] = orders.list.map((item) => ({
    id: `order-${item.id}`,
    content: `新增订单 ${item.orderNo}（¥${Number(item.amount).toLocaleString()}）`,
    time: relativeTime(item.createdAt),
    type: 'order',
    sortAt: item.createdAt,
  }))

  activities.value = [...customerItems, ...orderItems]
    .sort((a, b) => b.sortAt.localeCompare(a.sortAt))
    .slice(0, 8)
    .map(({ id, content, time, type }) => ({ id, content, time, type }))
}

async function loadDashboard() {
  loading.value = true
  try {
    const [overviewData, trendData, sourceData, rankingData] = await Promise.all([
      getOverview(),
      getSalesTrend(),
      getCustomerSource(),
      getRanking(),
    ])

    metrics.value = buildMetricCards(overviewData)
    trendDays.value = trendData.list.map((item) => weekdayLabel(item.date))
    trendAmounts.value = trendData.list.map((item) => item.amount)
    sources.value = sourceData.list
    ranking.value = rankingData.list
    await loadActivities()
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void loadDashboard()
})
</script>

<style scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.welcome-panel {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 24px;
  background: linear-gradient(135deg, #1677ff 0%, #4096ff 55%, #69b1ff 100%);
  color: #fff;
  border-radius: 12px;
  padding: 24px 28px;
  margin-bottom: 16px;
  box-shadow: 0 8px 24px rgba(22, 119, 255, 0.18);
}

.welcome-left h1 {
  font-size: 24px;
  font-weight: 700;
  margin-bottom: 8px;
}

.welcome-left p {
  font-size: 14px;
  opacity: 0.92;
  max-width: 560px;
  line-height: 1.6;
}

.welcome-right {
  text-align: right;
  min-width: 180px;
}

.date-label {
  font-size: 12px;
  opacity: 0.8;
  margin-bottom: 4px;
}

.date-value {
  font-size: 18px;
  font-weight: 600;
  margin-bottom: 6px;
}

.admin-name {
  font-size: 13px;
  opacity: 0.9;
}

.section-row {
  margin-bottom: 16px;
}

.section-row :deep(.el-col) {
  margin-bottom: 16px;
}

@media (max-width: 992px) {
  .welcome-panel {
    flex-direction: column;
    align-items: flex-start;
  }

  .welcome-right {
    text-align: left;
  }
}
</style>
