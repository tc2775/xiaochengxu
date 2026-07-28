<template>
  <el-card shadow="never" class="filter-card" :body-style="{ padding: '16px 20px 4px' }">
    <el-form :model="local" label-width="70px" @submit.prevent>
      <el-row :gutter="12">
        <el-col :xs="24" :sm="12" :md="8" :lg="6">
          <el-form-item label="关键词">
            <el-input v-model="local.keyword" clearable placeholder="姓名/账号/手机号" />
          </el-form-item>
        </el-col>
        <el-col :xs="24" :sm="12" :md="8" :lg="6">
          <el-form-item label="部门">
            <el-select v-model="local.department" clearable placeholder="全部部门" style="width: 100%">
              <el-option
                v-for="item in DEPARTMENT_OPTIONS"
                :key="item"
                :label="item"
                :value="item"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :xs="24" :sm="12" :md="8" :lg="6">
          <el-form-item label="状态">
            <el-select v-model="local.status" clearable placeholder="全部状态" style="width: 100%">
              <el-option
                v-for="item in STATUS_OPTIONS"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :xs="24" :sm="12" :md="8" :lg="6">
          <el-form-item label-width="0">
            <div class="filter-actions">
              <el-button type="primary" @click="emitSearch">查询</el-button>
              <el-button @click="emitReset">重置</el-button>
            </div>
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
  </el-card>
</template>

<script setup lang="ts">
import { reactive, watch } from 'vue'
import { DEPARTMENT_OPTIONS, STATUS_OPTIONS, type SalesFilterQuery } from './constants'

const props = defineProps<{
  modelValue: SalesFilterQuery
}>()

const emit = defineEmits<{
  'update:modelValue': [value: SalesFilterQuery]
  search: []
  reset: []
}>()

const local = reactive<SalesFilterQuery>({ ...props.modelValue })

watch(
  () => props.modelValue,
  (val) => Object.assign(local, val),
)

function emitSearch() {
  emit('update:modelValue', { ...local })
  emit('search')
}

function emitReset() {
  emit('reset')
}
</script>

<style scoped>
.filter-card {
  border: none;
  border-radius: 10px;
  margin-bottom: 16px;
}

.filter-actions {
  display: flex;
  gap: 8px;
}
</style>
