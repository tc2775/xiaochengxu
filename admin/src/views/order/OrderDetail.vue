<template>
  <div v-loading="loading" class="order-detail">
    <template v-if="order">
      <div class="page-header">
        <div>
          <h2>订单详情</h2>
          <p>查看订单、客户、商品与销售负责人信息</p>
        </div>
        <div class="header-actions">
          <el-button @click="goBack">返回列表</el-button>
          <el-button type="warning" @click="statusVisible = true">修改状态</el-button>
          <el-button type="danger" @click="handleRemove">删除订单</el-button>
        </div>
      </div>

      <el-row :gutter="16">
        <el-col :xs="24" :lg="12">
          <el-card shadow="never" class="info-card">
            <template #header>
              <div class="panel-header">
                <span class="panel-title">订单信息</span>
                <el-tag :type="statusTag" effect="light">{{ statusLabel(order.status) }}</el-tag>
              </div>
            </template>
            <el-descriptions :column="1" border>
              <el-descriptions-item label="订单编号">{{ order.orderNo }}</el-descriptions-item>
              <el-descriptions-item label="创建时间">{{ formatDateTime(order.createdAt) }}</el-descriptions-item>
              <el-descriptions-item label="状态">{{ statusLabel(order.status) }}</el-descriptions-item>
              <el-descriptions-item label="订单金额">
                <span class="amount">¥{{ Number(order.amount).toLocaleString() }}</span>
              </el-descriptions-item>
            </el-descriptions>
          </el-card>
        </el-col>

        <el-col :xs="24" :lg="12">
          <el-card shadow="never" class="info-card">
            <template #header>
              <span class="panel-title">客户信息</span>
            </template>
            <el-descriptions :column="1" border>
              <el-descriptions-item label="客户名称">{{ order.customer.name }}</el-descriptions-item>
              <el-descriptions-item label="手机号">{{ order.customer.phone }}</el-descriptions-item>
            </el-descriptions>
          </el-card>
        </el-col>

        <el-col :xs="24" :lg="12">
          <el-card shadow="never" class="info-card">
            <template #header>
              <span class="panel-title">商品明细</span>
            </template>
            <el-table :data="order.items" stripe border>
              <el-table-column prop="productName" label="商品名称" min-width="140" />
              <el-table-column prop="quantity" label="数量" width="80" align="center" />
              <el-table-column label="单价" width="120" align="right">
                <template #default="{ row }">¥{{ Number(row.price).toLocaleString() }}</template>
              </el-table-column>
              <el-table-column label="小计" width="120" align="right">
                <template #default="{ row }">
                  ¥{{ (Number(row.price) * row.quantity).toLocaleString() }}
                </template>
              </el-table-column>
            </el-table>
          </el-card>
        </el-col>

        <el-col :xs="24" :lg="12">
          <el-card shadow="never" class="info-card">
            <template #header>
              <span class="panel-title">销售信息</span>
            </template>
            <el-descriptions :column="1" border>
              <el-descriptions-item label="负责人">{{ order.sales.name }}</el-descriptions-item>
              <el-descriptions-item label="联系电话">{{ order.sales.phone || '-' }}</el-descriptions-item>
            </el-descriptions>
          </el-card>
        </el-col>
      </el-row>

      <el-dialog v-model="statusVisible" title="修改订单状态" width="420px" destroy-on-close>
        <el-form label-width="90px">
          <el-form-item label="订单编号">
            <span>{{ order.orderNo }}</span>
          </el-form-item>
          <el-form-item label="订单状态">
            <el-select v-model="nextStatus" style="width: 100%">
              <el-option
                v-for="item in STATUS_OPTIONS"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="statusVisible = false">取消</el-button>
          <el-button type="primary" :loading="saving" @click="confirmStatus">确定</el-button>
        </template>
      </el-dialog>
    </template>

    <el-empty v-else-if="!loading" description="订单不存在或已删除">
      <el-button type="primary" @click="goBack">返回列表</el-button>
    </el-empty>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  STATUS_OPTIONS,
  formatDateTime,
  statusLabel,
  type OrderDetail,
  type OrderStatus,
} from '@/components/order/constants'
import { deleteOrder, getOrderDetail, updateOrder } from '@/api/order'

const route = useRoute()
const router = useRouter()

const loading = ref(false)
const saving = ref(false)
const order = ref<OrderDetail | null>(null)
const statusVisible = ref(false)
const nextStatus = ref<OrderStatus>('PROCESSING')
const orderId = computed(() => Number(route.params.id))

watch(
  order,
  (val) => {
    if (val) nextStatus.value = val.status
  },
  { immediate: true },
)

const statusTag = computed(() => {
  const status = order.value?.status
  if (status === 'COMPLETED') return 'success'
  if (status === 'PROCESSING') return 'primary'
  if (status === 'PENDING') return 'warning'
  if (status === 'REFUND') return 'danger'
  return 'info'
})

async function fetchDetail() {
  if (!orderId.value) return
  loading.value = true
  try {
    order.value = await getOrderDetail(orderId.value)
  } catch {
    order.value = null
  } finally {
    loading.value = false
  }
}

function goBack() {
  router.push('/order')
}

async function confirmStatus() {
  if (!order.value) return
  saving.value = true
  try {
    await updateOrder(order.value.id, { status: nextStatus.value })
    ElMessage.success('订单状态已更新')
    statusVisible.value = false
    await fetchDetail()
  } finally {
    saving.value = false
  }
}

async function handleRemove() {
  if (!order.value) return
  try {
    await ElMessageBox.confirm(`确认删除订单「${order.value.orderNo}」吗？`, '删除确认', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    })
    await deleteOrder(order.value.id)
    ElMessage.success('删除成功')
    router.push('/order')
  } catch {
    // cancelled
  }
}

onMounted(fetchDetail)
</script>

<style scoped>
.order-detail {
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

.info-card {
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

.amount {
  color: #fa541c;
  font-weight: 700;
}
</style>
