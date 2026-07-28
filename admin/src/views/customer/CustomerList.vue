<template>
  <div class="customer-list">
    <div class="page-header">
      <div>
        <h2>客户管理</h2>
        <p>管理客户资料、跟进状态与归属负责人</p>
      </div>
      <el-button type="primary" :icon="Plus" @click="goCreate">新增客户</el-button>
    </div>

    <CustomerFilter
      v-model="filterModel"
      @search="handleSearch"
      @reset="handleReset"
    />

    <CustomerTable
      :data="list"
      :total="total"
      :page="page"
      :page-size="pageSize"
      :loading="loading"
      @view="handleView"
      @edit="handleEdit"
      @remove="handleRemove"
      @update:page="handlePageChange"
      @update:page-size="handlePageSizeChange"
    />
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import CustomerFilter from '@/components/customer/CustomerFilter.vue'
import CustomerTable from '@/components/customer/CustomerTable.vue'
import {
  emptyFilter,
  type CustomerFilterQuery,
  type CustomerListItem,
} from '@/components/customer/constants'
import { deleteCustomer, getCustomerList } from '@/api/customer'

const router = useRouter()

const filterModel = ref<CustomerFilterQuery>(emptyFilter())
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const list = ref<CustomerListItem[]>([])
const loading = ref(false)

async function fetchList() {
  loading.value = true
  try {
    const result = await getCustomerList({
      page: page.value,
      pageSize: pageSize.value,
      keyword: filterModel.value.keyword || undefined,
      source: filterModel.value.source || undefined,
      level: filterModel.value.level || undefined,
      status: filterModel.value.status || undefined,
    })
    list.value = result.list
    total.value = result.total
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  page.value = 1
  fetchList()
}

function handleReset() {
  filterModel.value = emptyFilter()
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

function goCreate() {
  router.push('/customer/edit')
}

function handleView(row: CustomerListItem) {
  router.push(`/customer/detail/${row.id}`)
}

function handleEdit(row: CustomerListItem) {
  router.push(`/customer/edit/${row.id}`)
}

async function handleRemove(row: CustomerListItem) {
  try {
    await ElMessageBox.confirm(`确认删除客户「${row.name}」吗？`, '删除确认', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    })
    await deleteCustomer(row.id)
    ElMessage.success('删除成功')
    if (list.value.length === 1 && page.value > 1) {
      page.value -= 1
    }
    await fetchList()
  } catch {
    // cancelled or request failed
  }
}

onMounted(fetchList)
</script>

<style scoped>
.customer-list {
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
