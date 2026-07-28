<template>
  <div class="system-page" v-loading="loading">
    <div class="page-header">
      <div>
        <h2 class="page-title">角色权限</h2>
        <p class="page-desc">展示当前系统 RBAC 角色（只读）</p>
      </div>
    </div>

    <el-row :gutter="16">
      <el-col :xs="24" :sm="12" :lg="6" v-for="item in roles" :key="item.value">
        <el-card shadow="never" class="role-card">
          <div class="role-name">{{ item.label }}</div>
          <div class="role-code">{{ item.value }}</div>
          <div class="role-desc">{{ item.description }}</div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { getSystemRoles, type SystemRole } from '@/api/system'

const loading = ref(false)
const roles = ref<SystemRole[]>([])

onMounted(async () => {
  loading.value = true
  try {
    roles.value = await getSystemRoles()
  } finally {
    loading.value = false
  }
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

.role-card {
  border: none;
  border-radius: 10px;
  margin-bottom: 16px;
  min-height: 140px;
}

.role-name {
  font-size: 18px;
  font-weight: 700;
  color: #1f2a37;
}

.role-code {
  margin-top: 8px;
  color: #1677ff;
  font-size: 13px;
}

.role-desc {
  margin-top: 12px;
  color: #8c8c8c;
  font-size: 13px;
  line-height: 1.5;
}
</style>
