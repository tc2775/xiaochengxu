<template>
  <div class="system-page" v-loading="loading">
    <div class="page-header">
      <div>
        <h2 class="page-title">企业信息</h2>
        <p class="page-desc">维护当前企业基础资料</p>
      </div>
      <el-button type="primary" :loading="saving" @click="handleSave">保存修改</el-button>
    </div>

    <el-card shadow="never" class="panel">
      <el-form :model="form" label-width="100px" style="max-width: 560px">
        <el-form-item label="企业名称">
          <el-input v-model="form.name" placeholder="请输入企业名称" />
        </el-form-item>
        <el-form-item label="Logo">
          <el-input v-model="form.logo" placeholder="Logo URL（可选）" />
        </el-form-item>
        <el-form-item label="联系人">
          <el-input v-model="form.contactName" placeholder="请输入联系人" />
        </el-form-item>
        <el-form-item label="联系电话">
          <el-input v-model="form.contactPhone" placeholder="请输入联系电话" />
        </el-form-item>
        <el-form-item label="状态">
          <el-tag :type="form.status === 'ACTIVE' ? 'success' : 'info'">
            {{ form.status === 'ACTIVE' ? '正常' : '停用' }}
          </el-tag>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never" class="panel quota-panel" v-loading="quotaLoading">
      <template #header>
        <div class="quota-header">套餐使用情况</div>
      </template>

      <el-alert
        v-if="quotaError"
        :title="quotaError"
        type="error"
        show-icon
        :closable="false"
      />

      <template v-else-if="quota">
        <div class="quota-meta">
          <div class="quota-meta-item">
            <span class="label">当前套餐</span>
            <span class="value">{{ quota.plan.name || '未订阅' }}</span>
          </div>
          <div class="quota-meta-item">
            <span class="label">套餐状态</span>
            <el-tag :type="planStatusType" size="small">{{ planStatusText }}</el-tag>
          </div>
        </div>

        <div class="quota-row">
          <div class="quota-row-top">
            <span class="quota-title">员工使用量</span>
            <span class="quota-text">{{ formatUsage(quota.users) }}</span>
          </div>
          <el-progress
            :percentage="usagePercent(quota.users)"
            :stroke-width="10"
            :status="progressStatus(quota.users)"
          />
        </div>

        <div class="quota-row">
          <div class="quota-row-top">
            <span class="quota-title">客户使用量</span>
            <span class="quota-text">{{ formatUsage(quota.customers) }}</span>
          </div>
          <el-progress
            :percentage="usagePercent(quota.customers)"
            :stroke-width="10"
            :status="progressStatus(quota.customers)"
          />
        </div>
      </template>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import {
  getBillingQuota,
  type BillingQuota,
  type BillingQuotaUsage,
} from '@/api/billing'
import { getSystemTenant, updateSystemTenant } from '@/api/system'
import { useUserStore } from '@/store/user'

const userStore = useUserStore()
const loading = ref(false)
const saving = ref(false)
const quotaLoading = ref(false)
const quotaError = ref('')
const quota = ref<BillingQuota | null>(null)

const form = reactive({
  name: '',
  logo: '',
  contactName: '',
  contactPhone: '',
  status: 'ACTIVE',
})

const planStatusText = computed(() => {
  if (!quota.value?.plan.name) return '未订阅'
  return '生效中'
})

const planStatusType = computed(() => {
  return quota.value?.plan.name ? 'success' : 'info'
})

function formatUsage(usage: BillingQuotaUsage) {
  if (usage.unlimited) {
    return `${usage.current} / 不限`
  }
  return `${usage.current} / ${usage.limit}`
}

function usagePercent(usage: BillingQuotaUsage) {
  if (usage.unlimited || !usage.limit) return 0
  return Math.min(100, Math.round((usage.current / usage.limit) * 100))
}

function progressStatus(usage: BillingQuotaUsage) {
  if (usage.unlimited) return undefined
  const percent = usagePercent(usage)
  if (percent >= 100) return 'exception'
  if (percent >= 80) return 'warning'
  return undefined
}

async function loadTenant() {
  loading.value = true
  try {
    const data = await getSystemTenant()
    form.name = data.name
    form.logo = data.logo || ''
    form.contactName = data.contactName || ''
    form.contactPhone = data.contactPhone || ''
    form.status = data.status
  } finally {
    loading.value = false
  }
}

async function loadQuota() {
  quotaLoading.value = true
  quotaError.value = ''
  try {
    quota.value = await getBillingQuota()
  } catch (error) {
    quota.value = null
    const message =
      error instanceof Error && error.message
        ? error.message
        : '套餐额度加载失败，请稍后重试'
    quotaError.value = message
  } finally {
    quotaLoading.value = false
  }
}

async function handleSave() {
  if (!form.name.trim()) {
    ElMessage.warning('请填写企业名称')
    return
  }
  saving.value = true
  try {
    const updated = await updateSystemTenant({
      name: form.name.trim(),
      logo: form.logo || undefined,
      contactName: form.contactName || undefined,
      contactPhone: form.contactPhone || undefined,
    })
    userStore.setUserInfo({
      ...userStore.userInfo!,
      tenantId: updated.id,
      tenantName: updated.name,
    })
    ElMessage.success('企业信息已保存')
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  void loadTenant()
  void loadQuota()
})
</script>

<style scoped>
.system-page {
  max-width: 960px;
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
}

.quota-panel {
  margin-top: 16px;
}

.quota-header {
  font-weight: 600;
  color: #303133;
}

.quota-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 24px;
  margin-bottom: 20px;
}

.quota-meta-item {
  display: flex;
  align-items: center;
  gap: 10px;
}

.quota-meta-item .label {
  color: #909399;
  font-size: 13px;
}

.quota-meta-item .value {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}

.quota-row {
  margin-bottom: 18px;
}

.quota-row:last-child {
  margin-bottom: 0;
}

.quota-row-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.quota-title {
  font-size: 14px;
  color: #606266;
}

.quota-text {
  font-size: 13px;
  color: #303133;
  font-variant-numeric: tabular-nums;
}
</style>
