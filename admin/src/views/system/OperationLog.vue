<template>
  <div class="system-page" v-loading="loading">
    <div class="page-header">
      <div>
        <h2 class="page-title">操作记录</h2>
        <p class="page-desc">查看当前企业后台关键操作日志</p>
      </div>
    </div>

    <el-card shadow="never" class="panel">
      <el-form :inline="true" @submit.prevent>
        <el-form-item label="关键词">
          <el-input v-model="keyword" clearable placeholder="描述搜索" />
        </el-form-item>
        <el-form-item label="模块">
          <el-input v-model="module" clearable placeholder="如 system" style="width: 140px" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="reload">查询</el-button>
        </el-form-item>
      </el-form>

      <el-table :data="list" stripe border>
        <el-table-column prop="createdAt" label="时间" min-width="170">
          <template #default="{ row }">{{ formatTime(row.createdAt) }}</template>
        </el-table-column>
        <el-table-column prop="userName" label="操作人" min-width="120" />
        <el-table-column prop="module" label="模块" width="100" />
        <el-table-column prop="action" label="动作" width="140" />
        <el-table-column prop="description" label="描述" min-width="220" />
      </el-table>

      <div class="pager">
        <el-pagination
          background
          layout="prev, pager, next"
          :total="total"
          v-model:current-page="page"
          :page-size="pageSize"
          @current-change="loadList"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { getOperationLogs, type OperationLogItem } from '@/api/system'

const loading = ref(false)
const list = ref<OperationLogItem[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = 10
const keyword = ref('')
const module = ref('')

function formatTime(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('zh-CN')
}

async function loadList() {
  loading.value = true
  try {
    const res = await getOperationLogs({
      page: page.value,
      pageSize,
      keyword: keyword.value || undefined,
      module: module.value || undefined,
    })
    list.value = res.list
    total.value = res.total
  } finally {
    loading.value = false
  }
}

function reload() {
  page.value = 1
  void loadList()
}

onMounted(() => {
  void loadList()
})
</script>

<style scoped>
.system-page {
  max-width: 1100px;
}

.page-header {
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
}

.pager {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}
</style>
