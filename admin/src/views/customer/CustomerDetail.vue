<template>
  <div v-loading="loading" class="customer-detail">
    <template v-if="customer">
      <div class="page-header">
        <div>
          <h2>客户详情</h2>
          <p>查看客户基础信息、成交统计与跟进记录</p>
        </div>
        <div class="header-actions">
          <el-button @click="goBack">返回列表</el-button>
          <el-button type="primary" @click="goEdit">编辑客户</el-button>
        </div>
      </div>

      <el-row :gutter="16">
        <el-col :xs="24" :lg="14">
          <el-card shadow="never" class="info-card" :body-style="{ padding: '20px' }">
            <template #header>
              <div class="panel-header">
                <span class="panel-title">基础信息</span>
                <el-tag :type="statusTag" effect="plain">{{ statusLabel(customer.status) }}</el-tag>
              </div>
            </template>

            <el-descriptions :column="2" border>
              <el-descriptions-item label="姓名">{{ customer.name }}</el-descriptions-item>
              <el-descriptions-item label="手机号">{{ customer.phone }}</el-descriptions-item>
              <el-descriptions-item label="来源">{{ sourceLabel(customer.source) }}</el-descriptions-item>
              <el-descriptions-item label="等级">{{ levelLabel(customer.level) }}</el-descriptions-item>
              <el-descriptions-item label="负责人">{{ customer.owner.name }}</el-descriptions-item>
              <el-descriptions-item label="创建时间">
                {{ formatDateTime(customer.createdAt) }}
              </el-descriptions-item>
            </el-descriptions>
          </el-card>
        </el-col>

        <el-col :xs="24" :lg="10">
          <el-card shadow="never" class="stat-card" :body-style="{ padding: '20px' }">
            <template #header>
              <span class="panel-title">客户统计</span>
            </template>
            <div class="stat-grid">
              <div class="stat-item">
                <div class="stat-label">订单数量</div>
                <div class="stat-value">{{ customer.orderCount }}</div>
              </div>
              <div class="stat-item">
                <div class="stat-label">成交金额</div>
                <div class="stat-value">¥{{ Number(customer.dealAmount || 0).toLocaleString() }}</div>
              </div>
              <div class="stat-item full">
                <div class="stat-label">最近联系时间</div>
                <div class="stat-value small">{{ formatDateTime(customer.lastFollowTime) }}</div>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <div class="follow-wrap">
        <FollowRecord :records="customer.followRecords || []" />
      </div>
    </template>

    <el-empty v-else-if="!loading" description="客户不存在或已删除">
      <el-button type="primary" @click="goBack">返回列表</el-button>
    </el-empty>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import FollowRecord from '@/components/customer/FollowRecord.vue'
import {
  formatDateTime,
  levelLabel,
  sourceLabel,
  statusLabel,
  type CustomerDetail,
} from '@/components/customer/constants'
import { getCustomerDetail } from '@/api/customer'

const route = useRoute()
const router = useRouter()

const loading = ref(false)
const customer = ref<CustomerDetail | null>(null)
const customerId = computed(() => Number(route.params.id))

const statusTag = computed(() => {
  const status = customer.value?.status
  if (status === 'DEAL') return 'success'
  if (status === 'FOLLOWING') return 'primary'
  if (status === 'LOST') return 'info'
  return 'warning'
})

async function fetchDetail() {
  if (!customerId.value) return
  loading.value = true
  try {
    customer.value = await getCustomerDetail(customerId.value)
  } catch {
    customer.value = null
  } finally {
    loading.value = false
  }
}

function goBack() {
  router.push('/customer')
}

function goEdit() {
  router.push(`/customer/edit/${customerId.value}`)
}

onMounted(fetchDetail)
</script>

<style scoped>
.customer-detail {
  display: flex;
  flex-direction: column;
  min-height: 240px;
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

.header-actions {
  display: flex;
  gap: 8px;
}

.info-card,
.stat-card {
  border: none;
  border-radius: 10px;
  margin-bottom: 16px;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.panel-title {
  font-size: 16px;
  font-weight: 600;
  color: #1f2a37;
}

.stat-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.stat-item {
  background: #f7f9fc;
  border-radius: 10px;
  padding: 16px;
}

.stat-item.full {
  grid-column: 1 / -1;
}

.stat-label {
  color: #8c8c8c;
  font-size: 13px;
  margin-bottom: 8px;
}

.stat-value {
  color: #1f2a37;
  font-size: 24px;
  font-weight: 700;
}

.stat-value.small {
  font-size: 18px;
}

.follow-wrap {
  margin-top: 0;
}
</style>
