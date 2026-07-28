<template>
  <el-card shadow="never" class="filter-card" :body-style="{ padding: '16px 20px 4px' }">
    <el-form :model="local" label-width="80px" class="filter-form" @submit.prevent>
      <el-row :gutter="12">
        <el-col :xs="24" :sm="12" :md="8" :lg="6">
          <el-form-item label="关键词">
            <el-input v-model="local.keyword" clearable placeholder="客户名称/手机号" />
          </el-form-item>
        </el-col>
        <el-col :xs="24" :sm="12" :md="8" :lg="6">
          <el-form-item label="客户来源">
            <el-select v-model="local.source" clearable placeholder="全部来源" style="width: 100%">
              <el-option
                v-for="item in SOURCE_OPTIONS"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :xs="24" :sm="12" :md="8" :lg="6">
          <el-form-item label="客户等级">
            <el-select v-model="local.level" clearable placeholder="全部等级" style="width: 100%">
              <el-option
                v-for="item in LEVEL_OPTIONS"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :xs="24" :sm="12" :md="8" :lg="6">
          <el-form-item label="客户状态">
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
import {
  LEVEL_OPTIONS,
  SOURCE_OPTIONS,
  STATUS_OPTIONS,
  type CustomerFilterQuery,
} from './constants'

const props = defineProps<{
  modelValue: CustomerFilterQuery
}>()

const emit = defineEmits<{
  'update:modelValue': [value: CustomerFilterQuery]
  search: []
  reset: []
}>()

const local = reactive<CustomerFilterQuery>({ ...props.modelValue })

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
