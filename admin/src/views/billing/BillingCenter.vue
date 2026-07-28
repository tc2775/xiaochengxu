<template>
  <div class="billing-page" v-loading="loading">
    <div class="page-header">
      <div>
        <h2 class="page-title">套餐与计费</h2>
        <p class="page-desc">查看当前套餐、选择升级并完成模拟支付</p>
      </div>
      <el-button :loading="loading" @click="loadAll">刷新</el-button>
    </div>

    <el-alert
      v-if="pageError"
      class="mb16"
      :title="pageError"
      type="error"
      show-icon
      :closable="false"
    />

    <el-card shadow="never" class="panel">
      <template #header>
        <div class="card-title">当前套餐</div>
      </template>
      <el-descriptions v-if="current" :column="2" border>
        <el-descriptions-item label="套餐名称">
          {{ current.planName || '未订阅' }}
        </el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="current.status === 'ACTIVE' ? 'success' : 'info'" size="small">
            {{ statusLabel(current.status) }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="有效期起">
          {{ formatDate(current.startAt) }}
        </el-descriptions-item>
        <el-descriptions-item label="有效期止">
          {{ formatDate(current.endAt) }}
        </el-descriptions-item>
        <el-descriptions-item label="员工额度">
          {{ formatLimit(current.userLimit) }}
        </el-descriptions-item>
        <el-descriptions-item label="客户额度">
          {{ formatLimit(current.customerLimit) }}
        </el-descriptions-item>
        <el-descriptions-item label="套餐价格">
          {{ formatPrice(current.price) }}
        </el-descriptions-item>
        <el-descriptions-item label="自动续费">
          <el-switch
            v-model="autoRenewEnabled"
            :loading="autoRenewLoading"
            :disabled="!current.planId || autoRenewLoading"
            inline-prompt
            active-text="开"
            inactive-text="关"
            @change="handleAutoRenewChange"
          />
        </el-descriptions-item>
      </el-descriptions>
      <el-empty v-else description="暂无套餐信息" :image-size="72" />
    </el-card>

    <el-card shadow="never" class="panel">
      <template #header>
        <div class="card-title">可选套餐</div>
      </template>
      <el-row :gutter="16">
        <el-col
          v-for="plan in plans"
          :key="plan.id"
          :xs="24"
          :sm="12"
          :lg="8"
        >
          <div class="plan-card" :class="{ current: plan.id === current?.planId }">
            <div class="plan-name">
              {{ plan.name }}
              <el-tag v-if="plan.id === current?.planId" size="small" type="success">当前</el-tag>
            </div>
            <div class="plan-price">{{ formatPrice(plan.price) }}<span>/年</span></div>
            <p class="plan-desc">{{ plan.description || '暂无描述' }}</p>
            <div class="plan-limits">
              <div>员工额度：{{ formatLimit(plan.userLimit) }}</div>
              <div>客户额度：{{ formatLimit(plan.customerLimit) }}</div>
            </div>
            <el-button
              type="primary"
              :loading="creatingPlanId === plan.id"
              :disabled="plan.id === current?.planId"
              @click="handleSelectPlan(plan)"
            >
              选择套餐
            </el-button>
          </div>
        </el-col>
      </el-row>
      <el-empty v-if="!plans.length && !loading" description="暂无可用套餐" :image-size="72" />
    </el-card>

    <el-card v-if="pendingOrder" shadow="never" class="panel pending-panel">
      <template #header>
        <div class="card-title">待支付订单</div>
      </template>
      <div class="pending-body">
        <div>
          <div>订单号：{{ pendingOrder.orderNo }}</div>
          <div>
            订单类型：
            <el-tag :type="orderTypeTag(pendingOrder.type)" size="small">
              {{ orderTypeLabel(pendingOrder.type) }}
            </el-tag>
          </div>
          <div>套餐：{{ pendingOrder.planName || '-' }}</div>
          <div>金额：{{ formatPrice(pendingOrder.amount) }}</div>
          <div>
            状态：
            <el-tag type="warning" size="small">待支付</el-tag>
          </div>
        </div>
        <div class="pending-actions">
          <el-button
            type="success"
            :loading="payingId === pendingOrder.id"
            :disabled="cancellingId === pendingOrder.id"
            @click="handlePay(pendingOrder)"
          >
            模拟支付
          </el-button>
          <el-button
            :loading="cancellingId === pendingOrder.id"
            :disabled="payingId === pendingOrder.id"
            @click="handleCancel(pendingOrder)"
          >
            取消订单
          </el-button>
        </div>
      </div>
    </el-card>

    <el-card shadow="never" class="panel">
      <template #header>
        <div class="card-title">计费订单</div>
      </template>
      <el-table :data="orders" stripe border empty-text="暂无计费订单">
        <el-table-column prop="orderNo" label="订单号" min-width="180" />
        <el-table-column label="订单类型" width="120" align="center">
          <template #default="{ row }">
            <el-tag :type="orderTypeTag(row.type)" size="small">
              {{ orderTypeLabel(row.type) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="planName" label="套餐" min-width="110" />
        <el-table-column label="金额" width="110" align="right">
          <template #default="{ row }">{{ formatPrice(row.amount) }}</template>
        </el-table-column>
        <el-table-column label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="orderStatusType(row.status)" size="small">
              {{ orderStatusLabel(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="支付方式" width="110" align="center">
          <template #default="{ row }">{{ row.payChannel || '-' }}</template>
        </el-table-column>
        <el-table-column label="创建时间" min-width="170">
          <template #default="{ row }">{{ formatDate(row.createdAt) }}</template>
        </el-table-column>
        <el-table-column label="支付时间" min-width="170">
          <template #default="{ row }">{{ formatDate(row.paidAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="180" align="center" fixed="right">
          <template #default="{ row }">
            <template v-if="row.status === 'PENDING'">
              <el-button
                type="primary"
                link
                :loading="payingId === row.id"
                :disabled="cancellingId === row.id"
                @click="handlePay(row)"
              >
                模拟支付
              </el-button>
              <el-button
                type="danger"
                link
                :loading="cancellingId === row.id"
                :disabled="payingId === row.id"
                @click="handleCancel(row)"
              >
                取消订单
              </el-button>
            </template>
            <span v-else-if="row.status === 'PAID'" class="paid-text">已支付</span>
            <span v-else-if="row.status === 'CANCELLED'" class="muted">已取消</span>
            <span v-else class="muted">-</span>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  cancelBillingOrder,
  createBillingOrder,
  getBillingOrders,
  getBillingPlans,
  getCurrentBilling,
  payBillingOrder,
  updateAutoRenew,
  type BillingOrder,
  type BillingOrderStatus,
  type BillingOrderType,
  type BillingPlan,
  type CurrentBilling,
} from '@/api/billing'

const loading = ref(false)
const pageError = ref('')
const current = ref<CurrentBilling | null>(null)
const plans = ref<BillingPlan[]>([])
const orders = ref<BillingOrder[]>([])
const pendingOrder = ref<BillingOrder | null>(null)
const creatingPlanId = ref<number | null>(null)
const payingId = ref<number | null>(null)
const cancellingId = ref<number | null>(null)
const autoRenewEnabled = ref(false)
const autoRenewLoading = ref(false)

function formatPrice(value: number | null | undefined) {
  if (value === null || value === undefined) return '-'
  return `¥${Number(value).toLocaleString('zh-CN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`
}

function formatLimit(value: number | null | undefined) {
  if (value === null || value === undefined) return '-'
  if (value === 0) return '不限'
  return String(value)
}

function formatDate(value: string | null | undefined) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  const hh = String(date.getHours()).padStart(2, '0')
  const mm = String(date.getMinutes()).padStart(2, '0')
  return `${y}-${m}-${d} ${hh}:${mm}`
}

function statusLabel(status: string | null) {
  if (!status) return '未知'
  const map: Record<string, string> = {
    ACTIVE: '生效中',
    EXPIRED: '已过期',
    CANCELLED: '已取消',
  }
  return map[status] || status
}

function orderStatusLabel(status: BillingOrderStatus) {
  const map: Record<BillingOrderStatus, string> = {
    PENDING: '待支付',
    PAID: '已支付',
    CANCELLED: '已取消',
    CLOSED: '已关闭',
  }
  return map[status] || status
}

function orderStatusType(status: BillingOrderStatus) {
  if (status === 'PAID') return 'success'
  if (status === 'PENDING') return 'warning'
  if (status === 'CANCELLED' || status === 'CLOSED') return 'info'
  return undefined
}

function orderTypeLabel(type: BillingOrderType | string | undefined) {
  if (type === 'RENEWAL') return '自动续费'
  if (type === 'PURCHASE') return '套餐购买'
  return type || '-'
}

function orderTypeTag(type: BillingOrderType | string | undefined) {
  if (type === 'RENEWAL') return 'warning'
  if (type === 'PURCHASE') return 'primary'
  return 'info'
}

function syncAutoRenewFromCurrent(data: CurrentBilling | null) {
  autoRenewEnabled.value = Boolean(data?.autoRenew)
}

async function loadAll() {
  loading.value = true
  pageError.value = ''
  try {
    const [currentData, planList, orderList] = await Promise.all([
      getCurrentBilling(),
      getBillingPlans(),
      getBillingOrders(),
    ])
    current.value = currentData
    syncAutoRenewFromCurrent(currentData)
    plans.value = planList
    orders.value = orderList
    pendingOrder.value =
      orderList.find((item) => item.status === 'PENDING') || null
  } catch (error) {
    pageError.value =
      error instanceof Error && error.message
        ? error.message
        : '套餐与计费数据加载失败'
  } finally {
    loading.value = false
  }
}

async function handleAutoRenewChange(enabled: string | number | boolean) {
  const next = Boolean(enabled)
  const previous = Boolean(current.value?.autoRenew)
  if (next === previous) return

  autoRenewLoading.value = true
  try {
    await updateAutoRenew(next)
    ElMessage.success(next ? '已开启自动续费' : '已关闭自动续费')
    const refreshed = await getCurrentBilling()
    current.value = refreshed
    syncAutoRenewFromCurrent(refreshed)
  } catch {
    autoRenewEnabled.value = previous
    // 错误提示已由 request 拦截器展示
  } finally {
    autoRenewLoading.value = false
  }
}

async function handleSelectPlan(plan: BillingPlan) {
  try {
    await ElMessageBox.confirm(
      `确认为「${plan.name}」创建计费订单？金额 ${formatPrice(plan.price)}`,
      '选择套餐',
      { type: 'info', confirmButtonText: '创建订单', cancelButtonText: '取消' },
    )
  } catch {
    return
  }

  creatingPlanId.value = plan.id
  try {
    const order = await createBillingOrder(plan.id)
    pendingOrder.value = order
    ElMessage.success('订单已创建，请完成模拟支付')
    await loadAll()
    pendingOrder.value =
      orders.value.find((item) => item.id === order.id) || order
  } catch {
    // 错误已由 request 拦截器提示
  } finally {
    creatingPlanId.value = null
  }
}

async function handlePay(order: BillingOrder) {
  try {
    await ElMessageBox.confirm(
      `确认对订单 ${order.orderNo} 进行模拟支付？金额 ${formatPrice(order.amount)}`,
      '模拟支付',
      { type: 'warning', confirmButtonText: '确认支付', cancelButtonText: '取消' },
    )
  } catch {
    return
  }

  payingId.value = order.id
  try {
    await payBillingOrder(order.id)
    ElMessage.success('支付成功，套餐已更新')
    pendingOrder.value = null
    await loadAll()
  } catch {
    // 错误已由 request 拦截器提示
  } finally {
    payingId.value = null
  }
}

async function handleCancel(order: BillingOrder) {
  try {
    await ElMessageBox.confirm(
      `确认取消订单 ${order.orderNo}？取消后不可继续支付。`,
      '取消订单',
      { type: 'warning', confirmButtonText: '确认取消', cancelButtonText: '返回' },
    )
  } catch {
    return
  }

  cancellingId.value = order.id
  try {
    await cancelBillingOrder(order.id)
    ElMessage.success('订单已取消')
    if (pendingOrder.value?.id === order.id) {
      pendingOrder.value = null
    }
    await loadAll()
  } catch {
    // 错误已由 request 拦截器提示
  } finally {
    cancellingId.value = null
  }
}

onMounted(() => {
  void loadAll()
})
</script>

<style scoped>
.billing-page {
  max-width: 1100px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 16px;
}

.page-title {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
}

.page-desc {
  margin: 6px 0 0;
  color: #8c8c8c;
  font-size: 13px;
}

.panel {
  border: none;
  border-radius: 10px;
  margin-bottom: 16px;
}

.card-title {
  font-weight: 600;
  color: #303133;
}

.mb16 {
  margin-bottom: 16px;
}

.plan-card {
  border: 1px solid #ebeef5;
  border-radius: 10px;
  padding: 18px;
  margin-bottom: 16px;
  background: #fff;
  min-height: 220px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.plan-card.current {
  border-color: #409eff;
  box-shadow: 0 0 0 1px rgba(64, 158, 255, 0.15);
}

.plan-name {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 18px;
  font-weight: 700;
  color: #303133;
}

.plan-price {
  font-size: 26px;
  font-weight: 700;
  color: #409eff;
}

.plan-price span {
  margin-left: 4px;
  font-size: 13px;
  font-weight: 400;
  color: #909399;
}

.plan-desc {
  margin: 0;
  color: #606266;
  font-size: 13px;
  line-height: 1.5;
  min-height: 40px;
}

.plan-limits {
  color: #606266;
  font-size: 13px;
  line-height: 1.7;
  flex: 1;
}

.pending-panel {
  border: 1px solid #f3d19e;
}

.pending-body {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  line-height: 1.8;
  color: #606266;
}

.pending-actions {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}

.paid-text {
  color: #67c23a;
  font-size: 13px;
}

.muted {
  color: #c0c4cc;
}
</style>
