<template>
  <el-container class="admin-layout">
    <el-aside width="220px" class="admin-aside">
      <div class="logo">
        <span class="logo-mark">88</span>
        <span class="logo-text">88bi8 CRM</span>
      </div>
      <el-menu
        :default-active="activeMenu"
        :default-openeds="defaultOpeneds"
        router
        background-color="#001529"
        text-color="rgba(255, 255, 255, 0.75)"
        active-text-color="#ffffff"
        class="admin-menu"
      >
        <template v-for="item in visibleMenus" :key="item.path">
          <el-sub-menu v-if="item.children?.length" :index="item.path">
            <template #title>
              <el-icon><component :is="item.icon" /></el-icon>
              <span>{{ item.title }}</span>
            </template>
            <el-menu-item
              v-for="child in item.children"
              :key="child.path"
              :index="child.path"
            >
              {{ child.title }}
            </el-menu-item>
          </el-sub-menu>
          <el-menu-item v-else :index="item.path">
            <el-icon><component :is="item.icon" /></el-icon>
            <span>{{ item.title }}</span>
          </el-menu-item>
        </template>
      </el-menu>
    </el-aside>

    <el-container>
      <el-header class="admin-header">
        <div class="header-left">
          <span class="page-title">{{ currentTitle }}</span>
        </div>
        <div class="header-right">
          <el-tag size="small" effect="light" type="primary">{{ tenantName }}</el-tag>
          <el-tag size="small" effect="plain" type="info">{{ roleText }}</el-tag>
          <el-avatar :size="32" class="avatar">
            {{ avatarText }}
          </el-avatar>
          <span class="username">{{ displayName }}</span>
          <el-button type="danger" link @click="handleLogout">退出</el-button>
        </div>
      </el-header>

      <el-main class="admin-main">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Odometer,
  User,
  Document,
  TrendCharts,
  DataAnalysis,
  Setting,
} from '@element-plus/icons-vue'
import { useUserStore } from '@/store/user'
import { getMenusByRole, roleLabel } from '@/utils/permission'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const iconMap: Record<string, unknown> = {
  '/dashboard': Odometer,
  '/customer': User,
  '/order': Document,
  '/sales': TrendCharts,
  '/report': DataAnalysis,
  '/system': Setting,
}

const visibleMenus = computed(() =>
  getMenusByRole(userStore.role).map((item) => ({
    ...item,
    icon: iconMap[item.path],
  })),
)

const defaultOpeneds = computed(() =>
  visibleMenus.value.filter((item) => item.children?.length).map((item) => item.path),
)

const activeMenu = computed(() => {
  if (route.path.startsWith('/customer')) return '/customer'
  if (route.path.startsWith('/order')) return '/order'
  if (route.path.startsWith('/sales')) return '/sales'
  if (route.path.startsWith('/system')) return route.path
  return route.path
})
const currentTitle = computed(() => (route.meta.title as string) || '首页')
const displayName = computed(() => userStore.displayName || '管理员')
const tenantName = computed(() => userStore.tenantName || '未绑定企业')
const roleText = computed(() => roleLabel(userStore.role))
const avatarText = computed(() => displayName.value.slice(0, 1).toUpperCase())

function handleLogout() {
  userStore.logout()
  router.push('/login')
}
</script>

<style scoped>
.admin-layout {
  height: 100%;
  min-height: 100vh;
}

.admin-aside {
  background: #001529;
  color: #fff;
  display: flex;
  flex-direction: column;
}

.logo {
  height: 64px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.logo-mark {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: linear-gradient(135deg, #1677ff, #69b1ff);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
}

.logo-text {
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0.5px;
}

.admin-menu {
  border-right: none;
  flex: 1;
}

.admin-menu .el-menu-item.is-active {
  background: #1677ff !important;
}

.admin-header {
  height: 64px;
  background: #fff;
  border-bottom: 1px solid #ebeef5;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
}

.page-title {
  font-size: 18px;
  font-weight: 600;
  color: #1f2a37;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.avatar {
  background: #1677ff;
  color: #fff;
  font-size: 14px;
}

.username {
  color: #606266;
  font-size: 14px;
}

.admin-main {
  background: #f0f2f5;
  padding: 20px;
}
</style>
