<template>
  <div class="customer-edit">
    <div class="page-header">
      <div>
        <h2>{{ isEdit ? '编辑客户' : '新增客户' }}</h2>
        <p>{{ isEdit ? '修改客户基础资料并同步到数据库' : '填写客户信息并创建到数据库' }}</p>
      </div>
      <el-button @click="goBack">返回列表</el-button>
    </div>

    <el-card v-loading="loadingDetail" shadow="never" class="form-card" :body-style="{ padding: '24px' }">
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="96px"
        class="edit-form"
        @submit.prevent
      >
        <el-row :gutter="24">
          <el-col :xs="24" :md="12">
            <el-form-item label="客户名称" prop="name">
              <el-input v-model="form.name" maxlength="30" placeholder="请输入客户名称" />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :md="12">
            <el-form-item label="手机号" prop="phone">
              <el-input v-model="form.phone" maxlength="11" placeholder="请输入手机号" />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :md="12">
            <el-form-item label="来源" prop="source">
              <el-select v-model="form.source" placeholder="请选择来源" style="width: 100%">
                <el-option
                  v-for="item in SOURCE_OPTIONS"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :xs="24" :md="12">
            <el-form-item label="等级" prop="level">
              <el-select v-model="form.level" placeholder="请选择等级" style="width: 100%">
                <el-option
                  v-for="item in LEVEL_OPTIONS"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :xs="24" :md="12">
            <el-form-item label="负责人">
              <el-input :model-value="ownerName" disabled />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :md="12">
            <el-form-item label="状态" prop="status">
              <el-select v-model="form.status" placeholder="请选择状态" style="width: 100%">
                <el-option
                  v-for="item in STATUS_OPTIONS"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <div class="form-actions">
          <el-button @click="goBack">取消</el-button>
          <el-button type="primary" :loading="saving" @click="handleSubmit">保存</el-button>
        </div>
      </el-form>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import {
  LEVEL_OPTIONS,
  SOURCE_OPTIONS,
  STATUS_OPTIONS,
  type CustomerFormModel,
} from '@/components/customer/constants'
import { createCustomer, getCustomerDetail, updateCustomer } from '@/api/customer'
import { useUserStore } from '@/store/user'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const formRef = ref<FormInstance>()
const saving = ref(false)
const loadingDetail = ref(false)

const editId = computed(() => {
  const id = route.params.id
  return id ? Number(id) : undefined
})
const isEdit = computed(() => Boolean(editId.value))
const ownerName = computed(() => userStore.displayName || '当前用户')

const form = reactive<CustomerFormModel>({
  name: '',
  phone: '',
  source: '',
  level: '',
  status: 'POTENTIAL',
  ownerId: Number(userStore.userInfo?.id) || undefined,
})

const rules: FormRules<CustomerFormModel> = {
  name: [{ required: true, message: '请输入客户名称', trigger: 'blur' }],
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1\d{10}$/, message: '请输入正确的11位手机号', trigger: 'blur' },
  ],
  source: [{ required: true, message: '请选择来源', trigger: 'change' }],
  level: [{ required: true, message: '请选择等级', trigger: 'change' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }],
}

async function loadDetail() {
  if (!editId.value) return
  loadingDetail.value = true
  try {
    const customer = await getCustomerDetail(editId.value)
    Object.assign(form, {
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
      source: customer.source,
      level: customer.level,
      status: customer.status,
      ownerId: customer.ownerId,
    })
  } catch {
    router.replace('/customer')
  } finally {
    loadingDetail.value = false
  }
}

function goBack() {
  router.push('/customer')
}

async function handleSubmit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  saving.value = true
  try {
    const payload: CustomerFormModel = {
      name: form.name,
      phone: form.phone,
      source: form.source,
      level: form.level,
      status: form.status,
      ownerId: form.ownerId || Number(userStore.userInfo?.id),
    }

    if (isEdit.value && editId.value) {
      await updateCustomer(editId.value, payload)
      ElMessage.success('客户更新成功')
      router.push(`/customer/detail/${editId.value}`)
    } else {
      const created = await createCustomer(payload)
      ElMessage.success('客户创建成功')
      router.push(`/customer/detail/${created.id}`)
    }
  } finally {
    saving.value = false
  }
}

onMounted(loadDetail)
</script>

<style scoped>
.customer-edit {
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

.form-card {
  border: none;
  border-radius: 10px;
  max-width: 960px;
}

.edit-form {
  max-width: 880px;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding-top: 8px;
}
</style>
