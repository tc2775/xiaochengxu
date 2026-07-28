<template>
  <div class="order-list">
    <div class="page-header">
      <div>
        <h2>订单管理</h2>
        <p>统一查看订单状态、成交金额与售后处理</p>
      </div>
      <el-button type="primary" :icon="Plus" @click="openCreate">新增订单</el-button>
    </div>

    <OrderStats
      :total="stats.total"
      :amount="stats.amount"
      :pending="stats.pending"
      :refund="stats.refund"
    />

    <OrderFilter
      v-model="filterModel"
      @search="handleSearch"
      @reset="handleReset"
    />

    <OrderTable
      :data="list"
      :total="total"
      :page="page"
      :page-size="pageSize"
      :loading="loading"
      @view="handleView"
      @change-status="openStatusDialog"
      @remove="handleRemove"
      @update:page="handlePageChange"
      @update:page-size="handlePageSizeChange"
    />

    <el-dialog v-model="statusVisible" title="修改订单状态" width="420px" destroy-on-close>
      <el-form label-width="90px">
        <el-form-item label="订单编号">
          <span>{{ currentOrder?.orderNo }}</span>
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

    <el-dialog v-model="createVisible" title="新增订单" width="560px" destroy-on-close>
      <el-form ref="createFormRef" :model="createForm" :rules="createRules" label-width="96px">
        <el-form-item label="客户" prop="customerId">
          <el-select
            v-model="createForm.customerId"
            filterable
            placeholder="请选择客户"
            style="width: 100%"
          >
            <el-option
              v-for="item in customers"
              :key="item.id"
              :label="`${item.name}（${item.phone}）`"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="商品" prop="productId">
          <el-select
            v-model="createForm.productId"
            placeholder="请选择商品"
            style="width: 100%"
            @change="syncAmount"
          >
            <el-option
              v-for="item in products"
              :key="item.id"
              :label="`${item.name}（¥${item.price}）`"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="数量" prop="quantity">
          <el-input-number v-model="createForm.quantity" :min="1" :max="99" @change="syncAmount" />
        </el-form-item>
        <el-form-item label="金额" prop="amount">
          <el-input-number v-model="createForm.amount" :min="0" :step="100" />
        </el-form-item>
        <el-form-item label="销售" prop="salesId">
          <el-select v-model="createForm.salesId" filterable placeholder="请选择销售" style="width: 100%">
            <el-option
              v-for="item in salesUsers"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-select v-model="createForm.status" style="width: 100%">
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
        <el-button @click="createVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="confirmCreate">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import OrderStats from '@/components/order/OrderStats.vue'
import OrderFilter from '@/components/order/OrderFilter.vue'
import OrderTable from '@/components/order/OrderTable.vue'
import {
  emptyOrderFilter,
  STATUS_OPTIONS,
  type OrderFilterQuery,
  type OrderListItem,
  type OrderProductOption,
  type OrderStats as OrderStatsModel,
  type OrderStatus,
} from '@/components/order/constants'
import {
  createOrder,
  deleteOrder,
  getOrderList,
  getOrderProducts,
  getOrderSalesUsers,
  getOrderStats,
  updateOrder,
} from '@/api/order'
import { getCustomerList } from '@/api/customer'
import type { CustomerListItem } from '@/components/customer/constants'

const router = useRouter()

const filterModel = ref<OrderFilterQuery>(emptyOrderFilter())
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const list = ref<OrderListItem[]>([])
const loading = ref(false)
const saving = ref(false)

const stats = ref<OrderStatsModel>({
  total: 0,
  amount: 0,
  pending: 0,
  refund: 0,
})

const statusVisible = ref(false)
const createVisible = ref(false)
const currentOrder = ref<OrderListItem | null>(null)
const nextStatus = ref<OrderStatus>('PROCESSING')

const customers = ref<CustomerListItem[]>([])
const products = ref<OrderProductOption[]>([])
const salesUsers = ref<Array<{ id: number; name: string; role: string }>>([])

const createFormRef = ref<FormInstance>()
const createForm = reactive({
  customerId: undefined as number | undefined,
  productId: undefined as number | undefined,
  salesId: undefined as number | undefined,
  quantity: 1,
  amount: 3999,
  status: 'COMPLETED' as OrderStatus,
})

const createRules: FormRules = {
  customerId: [{ required: true, message: '请选择客户', trigger: 'change' }],
  productId: [{ required: true, message: '请选择商品', trigger: 'change' }],
  salesId: [{ required: true, message: '请选择销售', trigger: 'change' }],
  quantity: [{ required: true, message: '请输入数量', trigger: 'change' }],
  amount: [{ required: true, message: '请输入金额', trigger: 'change' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }],
}

async function fetchList() {
  loading.value = true
  try {
    const result = await getOrderList({
      page: page.value,
      pageSize: pageSize.value,
      keyword: filterModel.value.keyword || undefined,
      status: filterModel.value.status || undefined,
    })
    list.value = result.list
    total.value = result.total
  } finally {
    loading.value = false
  }
}

async function fetchStats() {
  stats.value = await getOrderStats()
}

async function loadOptions() {
  const [customerResult, productResult, salesResult] = await Promise.all([
    getCustomerList({ page: 1, pageSize: 100 }),
    getOrderProducts(),
    getOrderSalesUsers(),
  ])
  customers.value = customerResult.list
  products.value = productResult
  salesUsers.value = salesResult
}

function handleSearch() {
  page.value = 1
  fetchList()
}

function handleReset() {
  filterModel.value = emptyOrderFilter()
  page.value = 1
  fetchList()
}

function handlePageChange(value: number) {
  page.value = value
  fetchList()
}

function handlePageSizeChange(size: number) {
  pageSize.value = size
  page.value = 1
  fetchList()
}

function handleView(row: OrderListItem) {
  router.push(`/order/detail/${row.id}`)
}

function openStatusDialog(row: OrderListItem) {
  currentOrder.value = row
  nextStatus.value = row.status
  statusVisible.value = true
}

async function confirmStatus() {
  if (!currentOrder.value) return
  saving.value = true
  try {
    await updateOrder(currentOrder.value.id, { status: nextStatus.value })
    ElMessage.success('订单状态已更新')
    statusVisible.value = false
    await Promise.all([fetchList(), fetchStats()])
  } finally {
    saving.value = false
  }
}

async function handleRemove(row: OrderListItem) {
  try {
    await ElMessageBox.confirm(`确认删除订单「${row.orderNo}」吗？`, '删除确认', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    })
    await deleteOrder(row.id)
    ElMessage.success('删除成功')
    if (list.value.length === 1 && page.value > 1) page.value -= 1
    await Promise.all([fetchList(), fetchStats()])
  } catch {
    // cancelled
  }
}

async function openCreate() {
  await loadOptions()
  const defaultProduct = products.value.find((item) => item.name === '企业会员套餐') || products.value[0]
  const defaultCustomer = customers.value.find((item) => item.name === '张三') || customers.value[0]
  const defaultSales = salesUsers.value.find((item) => item.name === '王强') || salesUsers.value[0]
  Object.assign(createForm, {
    customerId: defaultCustomer?.id,
    productId: defaultProduct?.id,
    salesId: defaultSales?.id,
    quantity: 1,
    amount: defaultProduct ? defaultProduct.price : 3999,
    status: 'COMPLETED',
  })
  createVisible.value = true
}

function syncAmount() {
  const product = products.value.find((item) => item.id === createForm.productId)
  if (!product) return
  createForm.amount = product.price * createForm.quantity
}

async function confirmCreate() {
  const valid = await createFormRef.value?.validate().catch(() => false)
  if (!valid || !createForm.customerId || !createForm.productId || !createForm.salesId) return

  const product = products.value.find((item) => item.id === createForm.productId)
  if (!product) {
    ElMessage.error('请选择有效商品')
    return
  }

  saving.value = true
  try {
    const created = await createOrder({
      customerId: createForm.customerId,
      salesId: createForm.salesId,
      amount: createForm.amount,
      status: createForm.status,
      items: [
        {
          productId: product.id,
          quantity: createForm.quantity,
          price: product.price,
        },
      ],
    })
    ElMessage.success('订单创建成功')
    createVisible.value = false
    await Promise.all([fetchList(), fetchStats()])
    router.push(`/order/detail/${created.id}`)
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  await Promise.all([fetchList(), fetchStats(), loadOptions()])
})
</script>

<style scoped>
.order-list {
  display: flex;
  flex-direction: column;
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
</style>
