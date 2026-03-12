import { createRouter, createWebHistory } from 'vue-router'
import MainLayout from '@/components/Layout/MainLayout.vue'
import pinia from '@/stores'
import { usePermissionStore } from '@/stores/permission'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login/index.vue'),
    meta: { title: '登录' }
  },
  {
    path: '/',
    component: MainLayout,
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/Dashboard/index.vue'),
        meta: { title: '工作台' }
      },
      {
        path: 'inventory',
        name: 'Inventory',
        component: () => import('@/views/Inventory/index.vue'),
        meta: { title: '库存管理' }
      },
      {
        path: 'records',
        name: 'Records',
        component: () => import('@/views/Records/index.vue'),
        meta: { title: '出入库记录' }
      },
      {
        path: 'alert',
        name: 'Alert',
        component: () => import('@/views/Alert/index.vue'),
        meta: { title: '库存预警' }
      },
      {
        path: 'scanner',
        name: 'Scanner',
        component: () => import('@/views/Scanner/index.vue'),
        meta: { title: '扫码录入' }
      },
      {
        path: 'settings',
        name: 'Settings',
        component: () => import('@/views/Settings/index.vue'),
        meta: { title: '系统设置' }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach(async (to) => {
  const permissionStore = usePermissionStore(pinia)

  try {
    await permissionStore.initialize()
  } catch (error) {
    if (to.path === '/login') {
      return true
    }

    return { path: '/login', query: { redirect: to.fullPath } }
  }

  const isAuthenticated = permissionStore.isAuthenticated

  if (to.path === '/login') {
    if (isAuthenticated) {
      return { path: permissionStore.getFirstPath(), replace: true }
    }
    return true
  }

  if (!isAuthenticated) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }

  if (to.path === '/') {
    return true
  }

  if (permissionStore.hasRouteAccess(to.path)) {
    return true
  }

  const fallback = permissionStore.getFirstPath()
  if (fallback && fallback !== to.path) {
    return { path: fallback, replace: true }
  }

  return true
})

export default router
