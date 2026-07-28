<template>
  <div class="sales-page" v-loading="pageLoading">
    <div class="page-header">
      <div>
        <h2 class="page-title">销售管理</h2>
        <p class="page-desc">销售人员列表、业绩排行与团队管理</p>
      </div>
      <el-button type="primary" @click="openCreate">新增销售</el-button>
    </div>

    <el-row :gutter="16" class="stat-row">
      <el-col :xs="12" :sm="6" v-for="item in summaryCards" :key="item.label">
        <el-card shadow="never" class="stat-card" :body-style="{ padding: '18px 20px' }">
          <div class="stat-label">{{ item.label }}</div>
          <div class="stat-value">{{ item.value }}</div>
        </el-card>
      </el-col>
    </el-row>

    <SalesFilter v-model="filters" @search="handleSearch" @reset="handleReset" />
    <SalesTable
      :data="list"
      :total="total"
      v-model:page="page"
      v-model:pageSize="pageSize"
      :loading="tableLoading"
      @view="goDetail"
      @edit="openEdit"
      @remove="handleRemove"
    />

    <el-dialog
      v-model="dialogVisible"
      :title="editingId ? '编辑销售' : '新增销售'"
      width="520px"
      destroy-on-close
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item v-if="!editingId" label="登录账号" prop="username">
          <el-input v-model="form.username" placeholder="请输入登录账号" />
        </el-form-item>
        <el-form-item v-if="!editingId" label="登录密码" prop="password">
          <el-input v-model="form.password" type="password" show-password placeholder="请输入密码" />
        </el-form-item>
        <el-form-item label="姓名" prop="name">
          <el-input v-model="form.name" placeholder="请输入姓名" />
        </el-form-item>
        <el-form-item label="手机号" prop="phone">
          <el-input v-model="form.phone" placeholder="请输入手机号" />
        </el-form-item>
        <el-form-item label="部门" prop="department">
          <el-select v-model="form.department" placeholder="请选择部门" style="width: 100%">
            <el-option
              v-for="item in DEPARTMENT_OPTIONS"
              :key="item"
              :label="item"
              :value="item"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-select v-model="form.status" style="width: 100%">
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
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitForm">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import SalesFilter from '@/components/sales/SalesFilter.vue'
import SalesTable from '@/components/sales/SalesTable.vue'
import {
  DEPARTMENT_OPTIONS,
  STATUS_OPTIONS,
  emptySalesFilter,
  type SalesFilterQuery,
  type SalesFormModel,
  type SalesListItem,
  type SalesStats,
} from '@/components/sales/constants'
import {
  createSales,
  deleteSales,
  getSalesList,
  getSalesStats,
  updateSales,
} from '@/api/sales'

const router = useRouter()

const filters = reactive<SalesFilterQuery>(emptySalesFilter())
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const list = ref<SalesListItem[]>([])
const stats = ref<SalesStats>({ total: 0, customers: 0, orders: 0, amount: 0 })
const pageLoading = ref(false)
const tableLoading = ref(false)
const dialogVisible = ref(false)
const saving = ref(false)
const editingId = ref<number | null>(null)
const formRef = ref<FormInstance>()
const form = reactive<SalesFormModel>({
  username: '',
  password: '',
  name: '',
  phone: '',
  department: '销售一部',
  status: 'ACTIVE',
})

const rules: FormRules = {
  username: [{ required: true, message: '请输入登录账号', trigger: 'blur' }],
  password: [{ required: true, message: '请输入登录密码', trigger: 'blur' }],
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  phone: [{ required: true, message: '请输入手机号', trigger: 'blur' }],
  department: [{ required: true, message: '请选择部门', trigger: 'change' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }],
}

const summaryCards = computed(() => [
  { label: '销售人数', value: String(stats.value.total) },
  { label: '总客户数', value: String(stats.value.customers) },
  { label: '总订单数', value: String(stats.value.orders) },
  { label: '总成交金额', value: `¥${Number(stats.value.amount).toLocaleString()}` },
])

async function loadStats() {
  stats.value = await getSalesStats()
}

async function loadList() {
  tableLoading.value = true
  try {
    const result = await getSalesList({
      page: page.value,
      pageSize: pageSize.value,
      keyword: filters.keyword || undefined,
      department: filters.department || undefined,
      status: filters.status || undefined,
    })
    list.value = result.list
    total.value = result.total
  } finally {
    tableLoading.value = false
  }
}

async function refreshAll() {
  pageLoading.value = true
  try {
    await Promise.all([loadStats(), loadList()])
  } finally {
    pageLoading.value = false
  }
}

function handleSearch() {
  page.value = 1
  void loadList()
}

function handleReset() {
  Object.assign(filters, emptySalesFilter())
  page.value = 1
  void loadList()
}

function goDetail(row: SalesListItem) {
  router.push(`/sales/detail/${row.id}`)
}

function resetForm() {
  form.username = ''
  form.password = ''
  form.name = ''
  form.phone = ''
  form.department = '销售一部'
  form.status = 'ACTIVE'
}

function openCreate() {
  editingId.value = null
  resetForm()
  dialogVisible.value = true
}

function openEdit(row: SalesListItem) {
  editingId.value = row.id
  form.username = row.username
  form.password = ''
  form.name = row.name
  form.phone = row.phone
  form.department = row.department || '销售一部'
  form.status = row.status
  dialogVisible.value = true
}

async function submitForm() {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    saving.value = true
    try {
      if (editingId.value) {
        await updateSales(editingId.value, {
          name: form.name,
          phone: form.phone,
          department: form.department,
          status: form.status,
        })
        ElMessage.success('销售信息已更新')
      } else {
        await createSales({
          username: form.username,
          password: form.password,
          name: form.name,
          phone: form.phone,
          department: form.department,
          status: form.status,
        })
        ElMessage.success('销售人员已创建')
      }
      dialogVisible.value = false
      await refreshAll()
    } finally {
      saving.value = false
    }
  })
}

async function handleRemove(row: SalesListItem) {
  try {
    await ElMessageBox.confirm(`确认删除销售「${row.name}」吗？`, '提示', { type: 'warning' })
    await deleteSales(row.id)
    ElMessage.success('已删除')
    if (list.value.length === 1 && page.value > 1) page.value -= 1
    await refreshAll()
  } catch {
    // cancelled
  }
}

watch([page, pageSize], () => {
  void loadList()
})

onMounted(() => {
  void refreshAll()
})
</script>

<style scoped>
.sales-page {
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
  margin: 0;
  font-size: 22px;
  font-weight: 700;
  color: #1f2a37;
}

.page-desc {
  margin: 6px 0 0;
  color: #8c8c8c;
  font-size: 13px;
}

.stat-row {
  margin-bottom: 16px;
}

.stat-card {
  border: none;
  border-radius: 10px;
  margin-bottom: 12px;
}

.stat-label {
  color: #8c8c8c;
  font-size: 13px;
}

.stat-value {
  margin-top: 8px;
  font-size: 22px;
  font-weight: 700;
  color: #1f2a37;
}
</style>
