import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  createUser,
  deleteUser,
  getRolePermissions,
  getUsers,
  login as loginApi,
  updateRolePermissions,
  updateUser as updateUserApi
} from '@/api/auth'
import { DEFAULT_ROLE_PERMISSIONS, ROLE_OPTIONS, ROUTE_CATALOG } from '@/utils/permission'

const CURRENT_USER_KEY = 'warehouse_current_user_id_v1'

function normalizeRole(role) {
  if (!role) return null
  return role === 'admin' ? 'admin' : 'operator'
}

function normalizeUsers(list) {
  if (!Array.isArray(list)) return []

  return list
    .filter((item) => item && item.id != null && item.username)
    .map((item) => ({
      id: Number(item.id),
      username: String(item.username),
      realName: String(item.realName || item.username),
      role: normalizeRole(item.role),
      phone: String(item.phone || ''),
      status: Number(item.status) === 0 ? 0 : 1,
      lastLogin: String(item.lastLogin || '')
    }))
}

function normalizeRolePaths(role, paths) {
  const validPaths = ROUTE_CATALOG.map((item) => item.path)
  const unique = Array.from(new Set((Array.isArray(paths) ? paths : []).filter((item) => validPaths.includes(item))))

  if (role === 'admin') {
    if (!unique.includes('/dashboard')) unique.unshift('/dashboard')
    if (!unique.includes('/settings')) unique.push('/settings')
  } else {
    if (!unique.includes('/dashboard')) unique.unshift('/dashboard')
  }

  return unique
}

function normalizeRolePermissionMap(payload) {
  const data = payload || {}
  return {
    admin: normalizeRolePaths('admin', data.admin || DEFAULT_ROLE_PERMISSIONS.admin),
    operator: normalizeRolePaths('operator', data.operator || DEFAULT_ROLE_PERMISSIONS.operator)
  }
}

function readCurrentUserId() {
  const raw = localStorage.getItem(CURRENT_USER_KEY)
  if (raw == null || raw === '') return null

  const parsed = Number(raw)
  return Number.isFinite(parsed) ? parsed : null
}

function writeCurrentUserId(userId) {
  if (userId == null) {
    localStorage.removeItem(CURRENT_USER_KEY)
    return
  }

  localStorage.setItem(CURRENT_USER_KEY, String(userId))
}

export const usePermissionStore = defineStore('permission', () => {
  const users = ref([])
  const rolePermissions = ref(normalizeRolePermissionMap(DEFAULT_ROLE_PERMISSIONS))
  const currentUserId = ref(readCurrentUserId())
  const initialized = ref(false)
  const initializing = ref(null)

  const currentUser = computed(() => {
    const found = users.value.find((item) => item.id === currentUserId.value)
    if (!found || Number(found.status) === 0) {
      return null
    }
    return found
  })

  const currentRole = computed(() => currentUser.value?.role || 'operator')
  const isAuthenticated = computed(() => !!currentUser.value)

  const roleLabelMap = computed(() => {
    return ROLE_OPTIONS.reduce((acc, item) => {
      acc[item.value] = item.label
      return acc
    }, {})
  })

  const hasRouteAccess = (path, role = null) => {
    const resolvedRole = normalizeRole(role || currentUser.value?.role)
    if (!resolvedRole) return false

    const allowed = rolePermissions.value[resolvedRole] || []
    return allowed.includes(path)
  }

  const getAccessiblePaths = (role = null) => {
    const resolvedRole = normalizeRole(role || currentUser.value?.role)
    if (!resolvedRole) return []

    return rolePermissions.value[resolvedRole] || []
  }

  const getFirstPath = (role = null) => {
    const resolvedRole = normalizeRole(role || currentUser.value?.role)
    const allowed = rolePermissions.value[resolvedRole] || []

    for (const route of ROUTE_CATALOG) {
      if (allowed.includes(route.path)) {
        return route.path
      }
    }

    return '/dashboard'
  }

  const initialize = async (force = false) => {
    if (initialized.value && !force) {
      return
    }

    if (initializing.value) {
      await initializing.value
      return
    }

    initializing.value = (async () => {
      const [usersRes, permsRes] = await Promise.all([getUsers(), getRolePermissions()])
      users.value = normalizeUsers(usersRes.data || [])
      rolePermissions.value = normalizeRolePermissionMap(permsRes.data || {})

      const persistedId = readCurrentUserId()
      const stillValid = users.value.some((item) => item.id === persistedId && Number(item.status) === 1)
      currentUserId.value = stillValid ? persistedId : null
      writeCurrentUserId(currentUserId.value)

      initialized.value = true
    })()

    try {
      await initializing.value
    } finally {
      initializing.value = null
    }
  }

  const setCurrentUser = async (id) => {
    await initialize()

    const userId = Number(id)
    const valid = users.value.some((item) => item.id === userId && Number(item.status) === 1)
    if (!valid) return false

    currentUserId.value = userId
    writeCurrentUserId(currentUserId.value)
    return true
  }

  const login = async (username, password) => {
    const account = String(username || '').trim()
    const secret = String(password || '')

    if (!account || !secret) {
      return { ok: false, message: '账号和密码不能为空' }
    }

    try {
      const res = await loginApi({ username: account, password: secret })
      const payload = res.data || {}
      const user = payload.user || null
      const permissions = payload.permissions || []

      if (!user) {
        return { ok: false, message: '登录返回数据异常' }
      }

      const normalizedUser = normalizeUsers([user])[0]

      const index = users.value.findIndex((item) => item.id === normalizedUser.id)
      if (index === -1) {
        users.value.unshift(normalizedUser)
      } else {
        users.value[index] = normalizedUser
      }

      rolePermissions.value[normalizedUser.role] = normalizeRolePaths(normalizedUser.role, permissions)
      currentUserId.value = normalizedUser.id
      writeCurrentUserId(currentUserId.value)

      if (!initialized.value) {
        initialized.value = true
      }

      return { ok: true, user: normalizedUser }
    } catch (error) {
      return {
        ok: false,
        message: error?.response?.data?.message || error?.message || '登录失败'
      }
    }
  }

  const logout = () => {
    currentUserId.value = null
    writeCurrentUserId(null)
  }

  const saveRolePermissions = async (role, paths) => {
    const normalizedRole = normalizeRole(role)
    const res = await updateRolePermissions(normalizedRole, normalizeRolePaths(normalizedRole, paths))
    rolePermissions.value = normalizeRolePermissionMap(res.data || {})
    return rolePermissions.value
  }

  const resetRolePermissions = async () => {
    await saveRolePermissions('admin', DEFAULT_ROLE_PERMISSIONS.admin)
    await saveRolePermissions('operator', DEFAULT_ROLE_PERMISSIONS.operator)
  }

  const addUser = async (payload) => {
    const res = await createUser({ ...payload })
    const user = normalizeUsers([res.data])[0]
    users.value.unshift(user)
    return user
  }

  const updateUser = async (id, payload) => {
    const userId = Number(id)
    const res = await updateUserApi(userId, { ...payload })
    const updated = normalizeUsers([res.data])[0]
    const index = users.value.findIndex((item) => item.id === userId)

    if (index >= 0) {
      users.value[index] = updated
    } else {
      users.value.unshift(updated)
    }

    if (updated.id === currentUserId.value && Number(updated.status) === 0) {
      logout()
    }

    return updated
  }

  const removeUser = async (id) => {
    const userId = Number(id)
    await deleteUser(userId)
    users.value = users.value.filter((item) => item.id !== userId)

    if (!users.value.some((item) => item.id === currentUserId.value && Number(item.status) === 1)) {
      logout()
    }

    return true
  }

  const resetAll = async () => {
    logout()
    await initialize(true)
  }

  return {
    users,
    rolePermissions,
    currentUserId,
    currentUser,
    currentRole,
    isAuthenticated,
    roleLabelMap,
    routeCatalog: ROUTE_CATALOG,
    initialized,
    initialize,
    hasRouteAccess,
    getAccessiblePaths,
    getFirstPath,
    setCurrentUser,
    login,
    logout,
    saveRolePermissions,
    resetRolePermissions,
    addUser,
    updateUser,
    removeUser,
    resetAll
  }
})
