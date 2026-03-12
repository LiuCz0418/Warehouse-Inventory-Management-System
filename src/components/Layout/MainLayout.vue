<template>
  <el-container class="layout-container">
    <el-aside width="220px" class="aside-menu">
      <div class="logo-area">
        <el-icon :size="28"><Box /></el-icon>
        <span class="logo-text">库存管理系统</span>
      </div>
      <el-menu
        :default-active="activeMenu"
        background-color="#304156"
        text-color="#bfcbd9"
        active-text-color="#409EFF"
        router
      >
        <el-menu-item v-for="item in visibleMenuItems" :key="item.path" :index="item.path">
          <el-icon><component :is="item.icon" /></el-icon>
          <span>{{ item.title }}</span>
        </el-menu-item>
      </el-menu>
    </el-aside>

    <el-container>
      <el-header class="header">
        <div class="header-left">
          <el-breadcrumb separator="/">
            <el-breadcrumb-item :to="{ path: '/' }">首页</el-breadcrumb-item>
            <el-breadcrumb-item>{{ currentPageTitle }}</el-breadcrumb-item>
          </el-breadcrumb>
        </div>
        <div class="header-right">
          <el-button v-if="showScannerEntry" type="primary" @click="openScanner">
            <el-icon><Camera /></el-icon>
            扫码录入
          </el-button>
          <el-avatar :size="32" style="background-color: #409EFF;">
            <el-icon><User /></el-icon>
          </el-avatar>
          <el-select
            v-model="selectedUserId"
            size="small"
            class="user-switch"
            placeholder="切换用户"
            @change="handleUserSwitch"
          >
            <el-option
              v-for="item in activeUsers"
              :key="item.id"
              :label="`${item.realName} (${item.username})`"
              :value="item.id"
            />
          </el-select>
          <span class="username">{{ currentUserName }}</span>
          <el-tag size="small" effect="plain">{{ currentUserRoleLabel }}</el-tag>
          <el-button link type="danger" @click="handleLogout">退出</el-button>
        </div>
      </el-header>

      <el-main class="main-content">
        <router-view />
      </el-main>
    </el-container>

    <el-dialog
      v-model="scannerVisible"
      title="条形码扫描"
      width="750px"
      :before-close="handleCloseScanner"
      destroy-on-close
    >
      <BarcodeScanner
        v-if="scannerVisible"
        @scan-success="handleScanSuccess"
        @close="scannerVisible = false"
      />
    </el-dialog>
  </el-container>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import BarcodeScanner from '@/components/BarcodeScanner/BarcodeScanner.vue'
import { usePermissionStore } from '@/stores/permission'

const route = useRoute()
const router = useRouter()
const scannerVisible = ref(false)
const permissionStore = usePermissionStore()
const selectedUserId = ref(permissionStore.currentUserId)

const menuItems = [
  { path: '/dashboard', title: '工作台', icon: 'Odometer' },
  { path: '/inventory', title: '库存管理', icon: 'Goods' },
  { path: '/records', title: '出入库记录', icon: 'List' },
  { path: '/alert', title: '库存预警', icon: 'Warning' },
  { path: '/scanner', title: '扫码录入', icon: 'Camera' },
  { path: '/settings', title: '系统设置', icon: 'Setting' }
]

const visibleMenuItems = computed(() => {
  return menuItems.filter((item) => permissionStore.hasRouteAccess(item.path))
})

const showScannerEntry = computed(() => permissionStore.hasRouteAccess('/scanner'))
const activeUsers = computed(() => permissionStore.users.filter((item) => Number(item.status) === 1))
const activeMenu = computed(() => route.path)

const currentPageTitle = computed(() => {
  return route.meta?.title || '工作台'
})

const currentUserName = computed(() => {
  return permissionStore.currentUser?.realName || '未登录用户'
})

const currentUserRoleLabel = computed(() => {
  const role = permissionStore.currentUser?.role || 'operator'
  return permissionStore.roleLabelMap[role] || role
})

const openScanner = () => {
  if (!showScannerEntry.value) {
    ElMessage.warning('当前角色无扫码权限')
    return
  }

  scannerVisible.value = true
}

const handleCloseScanner = (done) => {
  done()
}

const handleScanSuccess = (result) => {
  ElMessage.success(`扫描成功: ${result.name || result.barcode}`)
}

const handleUserSwitch = async (userId) => {
  const ok = await permissionStore.setCurrentUser(userId)
  if (!ok) {
    ElMessage.error('切换用户失败')
    return
  }

  if (!permissionStore.hasRouteAccess(route.path)) {
    await router.replace(permissionStore.getFirstPath())
  }
}

const handleLogout = async () => {
  permissionStore.logout()
  scannerVisible.value = false
  await router.replace('/login')
}

watch(
  () => permissionStore.currentUserId,
  (value) => {
    selectedUserId.value = value
  },
  { immediate: true }
)
</script>

<style scoped>
.layout-container {
  width: 100%;
  height: 100vh;
}

.aside-menu {
  background-color: #304156;
  overflow-y: auto;
  overflow-x: hidden;
}

.aside-menu .el-menu {
  border-right: none;
}

.logo-area {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: #fff;
  background-color: #263445;
  padding: 0 20px;
}

.logo-text {
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 1px;
  white-space: nowrap;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #fff;
  box-shadow: 0 1px 4px rgba(0, 21, 41, 0.08);
  padding: 0 20px;
  height: 60px;
  z-index: 10;
}

.header-left {
  display: flex;
  align-items: center;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.username {
  font-size: 14px;
  color: #606266;
  font-weight: 500;
}

.user-switch {
  width: 190px;
}

.main-content {
  background: #f0f2f5;
  padding: 20px;
  overflow-y: auto;
}
</style>
