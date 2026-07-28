<template>
  <div class="detail-page" v-loading="loading">
    <div class="page-header">
      <div>
        <el-button link type="primary" @click="goBack">← 返回列表</el-button>
        <h2 class="page-title">销售详情</h2>
        <p class="page-desc">查看销售基本信息、客户、订单与业绩</p>
      </div>
      <el-button type="primary" :disabled="!detail" @click="goEdit">编辑资料</el-button>
    </div>

    <template v-if="detail">
      <el-row :gutter="16">
        <el-col :xs="24" :lg="8">
          <el-card shadow="never" class="panel-card" :body-style="{ padding: '24px' }">
            <div class="profile">
              <el-avatar :size="72" class="avatar">{{ detail.avatar }}</el-avatar>
              <div>
                <div class="name">{{ detail.name }}</div>
                <div class="meta">{{ detail.department || '未分配部门' }} · {{ detail.username }}</div>
                <el-tag :type="detail.status === 'ACTIVE' ? 'success' : 'info'" effect="light">
                  {{ statusLabel(detail.status) }}
                </el-tag>
              </div>
            </div>
            <el-descriptions :column="1" class="info-desc">
              <el-descriptions-item label="手机号">{{ detail.phone || '-' }}</el-descriptions-item>
              <el-descriptions-item label="入职时间">{{ formatDateTime(detail.createdAt) }}</el-descriptions-item>
              <el-descriptions-item label="客户数量">{{ detail.customerCount }}</el-descriptions-item>
              <el-descriptions-item label="订单数量">{{ detail.orderCount }}</el-descriptions-item>
              <el-descriptions-item label="成交金额">
                <span class="amount">¥{{ Number(detail.salesAmount).toLocaleString() }}</span>
              </el-descriptions-item>
            </el-descriptions>
          </el-card>
        </el-col>

        <el-col :xs="24" :lg="16">
          <PerformanceChart :amounts="detail.performanceTrend" />
        </el-col>
      </el-row>

      <el-row :gutter="16" class="bottom-row">
        <el-col :xs="24" :lg="12">
          <el-card shadow="never" class="panel-card" :body-style="{ padding: '12px 20px 20px' }">
            <template #header>
              <div class="panel-header">
                <span class="panel-title">负责客户</span>
                <span class="panel-subtitle">共 {{ detail.customers.length }} 位</span>
              </div>
            </template>
            <el-table :data="detail.customers" stripe border empty-text="暂无客户">
              <el-table-column prop="name" label="客户" min-width="100" />
              <el-table-column prop="phone" label="手机号" min-width="120" />
              <el-table-column prop="level" label="等级" width="80" align="center" />
              <el-table-column label="状态" min-width="100">
                <template #default="{ row }">{{ customerStatusLabel(row.status) }}</template>
              </el-table-column>
              <el-table-column label="操作" width="90" align="center">
                <template #default="{ row }">
                  <el-button type="primary" link @click="goCustomer(row.id)">查看</el-button>
                </template>
              </el-table-column>
            </el-table>
          </el-card>
        </el-col>

        <el-col :xs="24" :lg="12">
          <el-card shadow="never" class="panel-card" :body-style="{ padding: '12px 20px 20px' }">
            <template #header>
              <div class="panel-header">
                <span class="panel-title">成交订单</span>
                <span class="panel-subtitle">共 {{ detail.orders.length }} 笔</span>
              </div>
            </template>
            <el-table :data="detail.orders" stripe border empty-text="暂无订单">
              <el-table-column prop="orderNo" label="订单号" min-width="140" />
              <el-table-column prop="productName" label="产品" min-width="120" />
              <el-table-column prop="amount" label="金额" min-width="100" align="right">
                <template #default="{ row }">¥{{ Number(row.amount).toLocaleString() }}</template>
              </el-table-column>
              <el-table-column label="状态" min-width="90">
                <template #default="{ row }">{{ orderStatusLabel(row.status) }}</template>
              </el-table-column>
              <el-table-column label="操作" width="90" align="center">
                <template #default="{ row }">
                  <el-button type="primary" link @click="goOrder(row.id)">查看</el-button>
                </template>
              </el-table-column>
            </el-table>
          </el-card>
        </el-col>
      </el-row>
    </template>

    <el-empty v-else-if="!loading" description="销售不存在或已删除" />
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import PerformanceChart from '@/components/sales/PerformanceChart.vue'
import { formatDateTime, statusLabel, type SalesDetail } from '@/components/sales/constants'
import { statusLabel as customerStatusLabel } from '@/components/customer/constants'
import { statusLabel as orderStatusLabel } from '@/components/order/constants'
import { getSalesDetail } from '@/api/sales'

const route = useRoute()
const router = useRouter()

const loading = ref(false)
const detail = ref<SalesDetail | null>(null)

async function loadDetail() {
  const id = Number(route.params.id)
  if (!id) {
    detail.value = null
    return
  }
  loading.value = true
  try {
    detail.value = await getSalesDetail(id)
  } catch {
    detail.value = null
    ElMessage.error('加载销售详情失败')
  } finally {
    loading.value = false
  }
}

function goBack() {
  router.push('/sales')
}

function goEdit() {
  router.push('/sales')
}

function goCustomer(id: number) {
  router.push(`/customer/detail/${id}`)
}

function goOrder(id: number) {
  router.push(`/order/detail/${id}`)
}

watch(
  () => route.params.id,
  () => {
    void loadDetail()
  },
)

onMounted(() => {
  void loadDetail()
})
</script>

<style scoped>
.detail-page {
  max-width: 1400px;
}

.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 16px;
}

.page-title {
  margin: 8px 0 0;
  font-size: 22px;
  font-weight: 700;
  color: #1f2a37;
}

.page-desc {
  margin: 6px 0 0;
  color: #8c8c8c;
  font-size: 13px;
}

.panel-card {
  border: none;
  border-radius: 10px;
  margin-bottom: 16px;
}

.profile {
  display: flex;
  gap: 16px;
  align-items: center;
  margin-bottom: 20px;
}

.avatar {
  background: #1677ff;
  color: #fff;
  font-size: 24px;
  font-weight: 700;
}

.name {
  font-size: 20px;
  font-weight: 700;
  color: #1f2a37;
}

.meta {
  margin: 4px 0 8px;
  color: #8c8c8c;
  font-size: 13px;
}

.info-desc {
  margin-top: 8px;
}

.amount {
  color: #fa541c;
  font-weight: 700;
}

.bottom-row {
  margin-top: 0;
}

.panel-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

.panel-title {
  font-size: 16px;
  font-weight: 700;
  color: #1f2a37;
}

.panel-subtitle {
  font-size: 12px;
  color: #8c8c8c;
}
</style>
