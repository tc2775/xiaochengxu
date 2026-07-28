<template>
  <div class="system-page" v-loading="loading">
    <div class="page-header">
      <div>
        <h2 class="page-title">员工管理</h2>
        <p class="page-desc">管理当前企业账号与角色</p>
      </div>
      <el-button type="primary" @click="openCreate">新增员工</el-button>
    </div>

    <el-card shadow="never" class="panel">
      <el-form :inline="true" @submit.prevent>
        <el-form-item label="关键词">
          <el-input v-model="keyword" clearable placeholder="姓名/账号/手机号" />
        </el-form-item>
        <el-form-item label="角色">
          <el-select v-model="role" clearable placeholder="全部" style="width: 140px">
            <el-option
              v-for="item in roleOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="reload">查询</el-button>
        </el-form-item>
      </el-form>

      <el-table :data="list" stripe border>
        <el-table-column prop="username" label="账号" min-width="120" />
        <el-table-column prop="name" label="姓名" min-width="120" />
        <el-table-column prop="phone" label="手机号" min-width="130" />
        <el-table-column label="角色" min-width="100">
          <template #default="{ row }">{{ roleLabel(row.role) }}</template>
        </el-table-column>
        <el-table-column label="状态" width="90" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 'ACTIVE' ? 'success' : 'info'" size="small">
              {{ row.status === 'ACTIVE' ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100" align="center">
          <template #default="{ row }">
            <el-button type="primary" link @click="openEdit(row)">编辑</el-button>
          </template>
        </el-table-column>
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

    <el-dialog v-model="visible" :title="editingId ? '编辑员工' : '新增员工'" width="480px" destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="80px">
        <el-form-item v-if="!editingId" label="账号" prop="username">
          <el-input v-model="form.username" />
        </el-form-item>
        <el-form-item v-if="!editingId" label="密码" prop="password">
          <el-input v-model="form.password" type="password" show-password placeholder="请输入登录密码" />
        </el-form-item>
        <el-form-item label="姓名" prop="name">
          <el-input v-model="form.name" />
        </el-form-item>
        <el-form-item label="手机号" prop="phone">
          <el-input v-model="form.phone" />
        </el-form-item>
        <el-form-item label="角色" prop="role">
          <el-select v-model="form.role" style="width: 100%">
            <el-option
              v-for="item in roleOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item v-if="editingId" label="状态" prop="status">
          <el-select v-model="form.status" style="width: 100%">
            <el-option label="启用" value="ACTIVE" />
            <el-option label="停用" value="DISABLED" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="visible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submit">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import {
  createSystemUser,
  getSystemRoles,
  getSystemUsers,
  updateSystemUser,
  type SystemRole,
  type SystemUser,
} from '@/api/system'
import { roleLabel } from '@/utils/permission'

const loading = ref(false)
const saving = ref(false)
const list = ref<SystemUser[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = 10
const keyword = ref('')
const role = ref('')
const roleOptions = ref<SystemRole[]>([])
const visible = ref(false)
const editingId = ref<number | null>(null)
const formRef = ref<FormInstance>()
const form = reactive({
  username: '',
  password: '',
  name: '',
  phone: '',
  role: 'SALES',
  status: 'ACTIVE',
})

const rules: FormRules = {
  username: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  password: [
    {
      validator: (_rule, value: string, callback) => {
        if (!editingId.value && !value) {
          callback(new Error('请输入登录密码'))
          return
        }
        callback()
      },
      trigger: 'blur',
    },
  ],
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  phone: [{ required: true, message: '请输入手机号', trigger: 'blur' }],
  role: [{ required: true, message: '请选择角色', trigger: 'change' }],
}

async function loadRoles() {
  roleOptions.value = await getSystemRoles()
}

async function loadList() {
  loading.value = true
  try {
    const res = await getSystemUsers({
      page: page.value,
      pageSize,
      keyword: keyword.value || undefined,
      role: role.value || undefined,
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

function openCreate() {
  editingId.value = null
  form.username = ''
  form.password = ''
  form.name = ''
  form.phone = ''
  form.role = 'SALES'
  form.status = 'ACTIVE'
  visible.value = true
}

function openEdit(row: SystemUser) {
  editingId.value = row.id
  form.username = row.username
  form.name = row.name
  form.phone = row.phone || ''
  form.role = row.role
  form.status = row.status
  visible.value = true
}

async function submit() {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    saving.value = true
    try {
      if (editingId.value) {
        await updateSystemUser(editingId.value, {
          name: form.name,
          phone: form.phone,
          role: form.role,
          status: form.status,
        })
        ElMessage.success('员工已更新')
      } else {
        await createSystemUser({
          username: form.username,
          password: form.password,
          name: form.name,
          phone: form.phone,
          role: form.role,
        })
        ElMessage.success('员工已创建')
      }
      visible.value = false
      await loadList()
    } finally {
      saving.value = false
    }
  })
}

onMounted(async () => {
  await loadRoles()
  await loadList()
})
</script>

<style scoped>
.system-page {
  max-width: 1100px;
}

.page-header {
  display: flex;
  justify-content: space-between;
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
