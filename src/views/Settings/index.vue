<template>
  <div class="settings-page">
    <div class="page-header">
      <h2 class="page-title">系统设置</h2>
    </div>

    <el-tabs v-model="activeTab">
      <el-tab-pane label="用户管理" name="users">
        <el-card shadow="hover" class="settings-card">
          <div class="section-header">
            <span>用户列表</span>
            <el-button type="primary" size="small" @click="handleAddUser">
              <el-icon><Plus /></el-icon> 添加用户
            </el-button>
          </div>
          <el-table :data="permissionStore.users" stripe border>
            <el-table-column prop="username" label="用户名" width="120" />
            <el-table-column prop="realName" label="真实姓名" width="120" />
            <el-table-column prop="role" label="角色" width="120">
              <template #default="{ row }">
                <el-tag :type="row.role === 'admin' ? 'danger' : 'info'" size="small">
                  {{ roleLabelMap[row.role] || row.role }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="phone" label="手机号" width="140" />
            <el-table-column prop="status" label="状态" width="100">
              <template #default="{ row }">
                <el-switch
                  v-model="row.status"
                  :active-value="1"
                  :inactive-value="0"
                  @change="handleUserStatusChange(row)"
                />
              </template>
            </el-table-column>
            <el-table-column prop="lastLogin" label="最后登录" min-width="160" />
            <el-table-column label="操作" width="160">
              <template #default="{ row }">
                <el-button type="primary" link size="small" @click="handleEditUser(row)">编辑</el-button>
                <el-button type="danger" link size="small" @click="handleDeleteUser(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-tab-pane>

      <el-tab-pane label="权限管理" name="permissions">
        <el-card shadow="hover" class="settings-card permission-card">
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form label-width="110px">
                <el-form-item label="当前登录用户">
                  <el-select v-model="selectedUserId" style="width: 100%" @change="handleSwitchCurrentUser">
                    <el-option
                      v-for="item in activePermissionUsers"
                      :key="item.id"
                      :label="`${item.realName} (${item.username})`"
                      :value="item.id"
                    />
                  </el-select>
                </el-form-item>
                <el-form-item label="编辑角色">
                  <el-select v-model="editingRole" style="width: 100%">
                    <el-option v-for="item in ROLE_OPTIONS" :key="item.value" :label="item.label" :value="item.value" />
                  </el-select>
                </el-form-item>
              </el-form>
            </el-col>
            <el-col :span="12">
              <el-alert
                type="info"
                :closable="false"
                show-icon
                :title="`当前用户: ${permissionStore.currentUser?.realName || '-'} (${roleLabelMap[permissionStore.currentUser?.role] || '-'})`"
              />
            </el-col>
          </el-row>

          <el-divider content-position="left">路由权限</el-divider>

          <el-checkbox-group v-model="editablePermissions" class="permission-grid">
            <el-checkbox
              v-for="routeItem in permissionStore.routeCatalog"
              :key="routeItem.path"
              :label="routeItem.path"
              border
            >
              {{ routeItem.title }}
              <span class="permission-path">{{ routeItem.path }}</span>
            </el-checkbox>
          </el-checkbox-group>

          <div class="permission-actions">
            <el-button type="primary" @click="saveRolePermissions">保存角色权限</el-button>
            <el-button @click="resetRolePermissions">恢复默认权限</el-button>
          </div>

          <el-divider content-position="left">权限摘要</el-divider>
          <el-table :data="roleSummary" border size="small">
            <el-table-column prop="roleLabel" label="角色" width="140" />
            <el-table-column prop="count" label="可访问页面数" width="120" />
            <el-table-column label="页面清单">
              <template #default="{ row }">
                <el-tag v-for="item in row.routes" :key="item" size="small" class="route-tag">{{ item }}</el-tag>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-tab-pane>

      <el-tab-pane label="供应商管理" name="suppliers">
        <el-card shadow="hover" class="settings-card">
          <div class="section-header">
            <span>供应商列表</span>
            <el-button type="primary" size="small" @click="handleAddSupplier">
              <el-icon><Plus /></el-icon> 添加供应商
            </el-button>
          </div>
          <el-table :data="suppliers" stripe border>
            <el-table-column prop="name" label="供应商名称" min-width="150" />
            <el-table-column prop="contact" label="联系人" width="120" />
            <el-table-column prop="phone" label="联系电话" width="140" />
            <el-table-column prop="email" label="邮箱" width="180" />
            <el-table-column prop="address" label="地址" min-width="200" show-overflow-tooltip />
            <el-table-column label="操作" width="160">
              <template #default="{ row }">
                <el-button type="primary" link size="small" @click="handleEditSupplier(row)">编辑</el-button>
                <el-button type="danger" link size="small" @click="handleDeleteSupplier(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-tab-pane>

      <el-tab-pane label="系统参数" name="params">
        <el-card shadow="hover" class="settings-card">
          <el-form label-width="160px" class="param-form">
            <el-divider content-position="left">预警设置</el-divider>
            <el-form-item label="默认最低库存">
              <el-input-number v-model="sysParams.defaultMinStock" :min="1" :max="1000" />
              <span class="param-hint">新建商品时的默认最低库存量</span>
            </el-form-item>
            <el-form-item label="预警检查频率">
              <el-select v-model="sysParams.alertFrequency" style="width: 200px">
                <el-option label="每小时" value="hourly" />
                <el-option label="每天" value="daily" />
                <el-option label="实时" value="realtime" />
              </el-select>
            </el-form-item>

            <el-divider content-position="left">扫码设置</el-divider>
            <el-form-item label="默认摄像头">
              <el-radio-group v-model="sysParams.defaultCamera">
                <el-radio label="environment">后置摄像头</el-radio>
                <el-radio label="user">前置摄像头</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item label="扫描去重间隔">
              <el-input-number v-model="sysParams.scanDedup" :min="100" :max="5000" :step="100" />
              <span class="param-hint">毫秒(ms)，相同条形码间隔内不重复触发</span>
            </el-form-item>
            <el-form-item label="扫描提示音">
              <el-switch v-model="sysParams.scanBeep" />
            </el-form-item>

            <el-divider content-position="left">通用设置</el-divider>
            <el-form-item label="系统名称">
              <el-input v-model="sysParams.systemName" style="width: 300px" />
            </el-form-item>
            <el-form-item label="每页显示数量">
              <el-select v-model="sysParams.pageSize" style="width: 200px">
                <el-option :label="10" :value="10" />
                <el-option :label="20" :value="20" />
                <el-option :label="50" :value="50" />
                <el-option :label="100" :value="100" />
              </el-select>
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="saveParams">保存设置</el-button>
              <el-button @click="resetParams">恢复默认</el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-tab-pane>
    </el-tabs>

    <el-dialog v-model="userDialogVisible" :title="isEditingUser ? '编辑用户' : '新增用户'" width="520px">
      <el-form ref="userFormRef" :model="userForm" :rules="userRules" label-width="90px">
        <el-form-item label="用户名" prop="username">
          <el-input v-model="userForm.username" placeholder="请输入用户名" />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input v-model="userForm.password" type="password" show-password placeholder="请输入密码" />
        </el-form-item>
        <el-form-item label="真实姓名" prop="realName">
          <el-input v-model="userForm.realName" placeholder="请输入真实姓名" />
        </el-form-item>
        <el-form-item label="角色" prop="role">
          <el-select v-model="userForm.role" style="width: 100%">
            <el-option v-for="item in ROLE_OPTIONS" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="手机号" prop="phone">
          <el-input v-model="userForm.phone" placeholder="请输入手机号" />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="userForm.status" :active-value="1" :inactive-value="0" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="userDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitUserForm">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="supplierDialogVisible" :title="isEditingSupplier ? '编辑供应商' : '新增供应商'" width="620px">
      <el-form ref="supplierFormRef" :model="supplierForm" :rules="supplierRules" label-width="100px">
        <el-form-item label="供应商名称" prop="name">
          <el-input v-model="supplierForm.name" placeholder="请输入供应商名称" />
        </el-form-item>
        <el-form-item label="联系人" prop="contact">
          <el-input v-model="supplierForm.contact" placeholder="请输入联系人" />
        </el-form-item>
        <el-form-item label="联系电话" prop="phone">
          <el-input v-model="supplierForm.phone" placeholder="请输入联系电话" />
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="supplierForm.email" placeholder="请输入邮箱" />
        </el-form-item>
        <el-form-item label="地址" prop="address">
          <el-input v-model="supplierForm.address" placeholder="请输入地址" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="supplierDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitSupplierForm">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { usePermissionStore } from '@/stores/permission'
import { ROLE_OPTIONS } from '@/utils/permission'

const PARAMS_STORAGE_KEY = 'warehouse_system_params_v1'

const route = useRoute()
const router = useRouter()
const permissionStore = usePermissionStore()

const activeTab = ref('users')

const roleLabelMap = computed(() => permissionStore.roleLabelMap)

const selectedUserId = ref(permissionStore.currentUserId)
const editingRole = ref('operator')
const editablePermissions = ref([])
const activePermissionUsers = computed(() => permissionStore.users.filter((item) => Number(item.status) === 1))

const roleSummary = computed(() => {
  return ROLE_OPTIONS.map((roleItem) => {
    const paths = permissionStore.getAccessiblePaths(roleItem.value)
    const routeNames = permissionStore.routeCatalog
      .filter((routeItem) => paths.includes(routeItem.path))
      .map((routeItem) => routeItem.title)

    return {
      role: roleItem.value,
      roleLabel: roleItem.label,
      count: paths.length,
      routes: routeNames
    }
  })
})

const defaultParams = {
  defaultMinStock: 10,
  alertFrequency: 'daily',
  defaultCamera: 'environment',
  scanDedup: 500,
  scanBeep: true,
  systemName: '仓库库存管理系统',
  pageSize: 20
}

const sysParams = ref({ ...defaultParams })

const userDialogVisible = ref(false)
const isEditingUser = ref(false)
const editingUserId = ref(null)
const userFormRef = ref(null)
const userForm = ref({
  username: '',
  password: '',
  realName: '',
  role: 'operator',
  phone: '',
  status: 1
})

const userRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{
    validator: (_rule, value, callback) => {
      if (!isEditingUser.value && !String(value || '').trim()) {
        callback(new Error('请输入密码'))
        return
      }
      callback()
    },
    trigger: 'blur'
  }],
  realName: [{ required: true, message: '请输入真实姓名', trigger: 'blur' }],
  role: [{ required: true, message: '请选择角色', trigger: 'change' }],
  phone: [{ required: true, message: '请输入手机号', trigger: 'blur' }]
}

const supplierDialogVisible = ref(false)
const isEditingSupplier = ref(false)
const editingSupplierId = ref(null)
const supplierFormRef = ref(null)
const supplierForm = ref({
  name: '',
  contact: '',
  phone: '',
  email: '',
  address: ''
})

const suppliers = ref([
  { id: 1, name: '供应商A', contact: '王经理', phone: '021-88887777', email: 'wangA@example.com', address: '上海市浦东新区XX路100号' },
  { id: 2, name: '供应商B', contact: '李经理', phone: '010-66665555', email: 'liB@example.com', address: '北京市朝阳区YY路200号' },
  { id: 3, name: '供应商C', contact: '赵经理', phone: '020-33334444', email: 'zhaoC@example.com', address: '广州市天河区ZZ路300号' },
  { id: 4, name: '供应商D', contact: '孙经理', phone: '0755-22223333', email: 'sunD@example.com', address: '深圳市南山区WW路400号' },
])

const supplierRules = {
  name: [{ required: true, message: '请输入供应商名称', trigger: 'blur' }],
  contact: [{ required: true, message: '请输入联系人', trigger: 'blur' }],
  phone: [{ required: true, message: '请输入联系电话', trigger: 'blur' }],
  email: [{ required: true, message: '请输入邮箱', trigger: 'blur' }]
}

const syncEditablePermissions = () => {
  editablePermissions.value = [...permissionStore.getAccessiblePaths(editingRole.value)]
}

const ensureCurrentRouteAccess = async () => {
  if (permissionStore.hasRouteAccess(route.path)) {
    return
  }

  const fallback = permissionStore.getFirstPath()
  if (fallback && fallback !== route.path) {
    await router.replace(fallback)
  }
}

const resetUserForm = () => {
  editingUserId.value = null
  userForm.value = {
    username: '',
    password: '',
    realName: '',
    role: 'operator',
    phone: '',
    status: 1
  }
}

const handleAddUser = () => {
  isEditingUser.value = false
  resetUserForm()
  userDialogVisible.value = true
}

const handleEditUser = (row) => {
  isEditingUser.value = true
  editingUserId.value = row.id
  userForm.value = {
    username: row.username,
    password: '',
    realName: row.realName,
    role: row.role,
    phone: row.phone,
    status: row.status
  }
  userDialogVisible.value = true
}

const submitUserForm = async () => {
  const valid = await userFormRef.value?.validate().catch(() => false)
  if (!valid) return

  const duplicate = permissionStore.users.find(
    (item) => item.username === userForm.value.username && item.id !== editingUserId.value
  )

  if (duplicate) {
    ElMessage.error('用户名已存在')
    return
  }

  try {
    if (isEditingUser.value && editingUserId.value != null) {
      const payload = { ...userForm.value }
      if (!String(payload.password || '').trim()) {
        delete payload.password
      }
      await permissionStore.updateUser(editingUserId.value, payload)
      ElMessage.success('用户已更新')
    } else {
      await permissionStore.addUser({
        ...userForm.value
      })
      ElMessage.success('用户已新增')
    }

    userDialogVisible.value = false
  } catch (error) {
    ElMessage.error(error?.response?.data?.message || error?.message || '保存失败')
  }
}

const handleDeleteUser = async (row) => {
  try {
    await ElMessageBox.confirm(`确认删除用户 ${row.username} 吗？`, '提示', { type: 'warning' })
    const success = await permissionStore.removeUser(row.id)
    if (success) {
      ElMessage.success('用户已删除')
      await ensureCurrentRouteAccess()
    }
  } catch (error) {
    // 用户取消
  }
}

const handleUserStatusChange = async (row) => {
  const previous = Number(row.status) === 0 ? 1 : 0
  try {
    await permissionStore.updateUser(row.id, { status: row.status })
    await ensureCurrentRouteAccess()
  } catch (error) {
    row.status = previous
    ElMessage.error(error?.response?.data?.message || error?.message || '状态更新失败')
  }
}

const handleSwitchCurrentUser = async (userId) => {
  const ok = await permissionStore.setCurrentUser(userId)
  if (!ok) {
    ElMessage.error('切换用户失败')
    return
  }

  ElMessage.success('当前登录用户已切换')
  await ensureCurrentRouteAccess()
}

const saveRolePermissions = async () => {
  try {
    await permissionStore.saveRolePermissions(editingRole.value, editablePermissions.value)
    ElMessage.success('角色权限已保存')
    await ensureCurrentRouteAccess()
  } catch (error) {
    ElMessage.error(error?.response?.data?.message || error?.message || '角色权限保存失败')
  }
}

const resetRolePermissions = async () => {
  try {
    await permissionStore.resetRolePermissions()
    syncEditablePermissions()
    ElMessage.info('已恢复默认权限')
    await ensureCurrentRouteAccess()
  } catch (error) {
    ElMessage.error(error?.response?.data?.message || error?.message || '恢复默认权限失败')
  }
}

const resetSupplierForm = () => {
  editingSupplierId.value = null
  supplierForm.value = {
    name: '',
    contact: '',
    phone: '',
    email: '',
    address: ''
  }
}

const handleAddSupplier = () => {
  isEditingSupplier.value = false
  resetSupplierForm()
  supplierDialogVisible.value = true
}

const handleEditSupplier = (row) => {
  isEditingSupplier.value = true
  editingSupplierId.value = row.id
  supplierForm.value = {
    name: row.name,
    contact: row.contact,
    phone: row.phone,
    email: row.email,
    address: row.address
  }
  supplierDialogVisible.value = true
}

const submitSupplierForm = async () => {
  const valid = await supplierFormRef.value?.validate().catch(() => false)
  if (!valid) return

  if (isEditingSupplier.value && editingSupplierId.value != null) {
    const index = suppliers.value.findIndex((item) => item.id === editingSupplierId.value)
    if (index > -1) {
      suppliers.value[index] = {
        ...suppliers.value[index],
        ...supplierForm.value
      }
    }
    ElMessage.success('供应商已更新')
  } else {
    const nextId = suppliers.value.length > 0 ? Math.max(...suppliers.value.map((item) => item.id)) + 1 : 1
    suppliers.value.unshift({
      id: nextId,
      ...supplierForm.value
    })
    ElMessage.success('供应商已新增')
  }

  supplierDialogVisible.value = false
}

const handleDeleteSupplier = async (row) => {
  try {
    await ElMessageBox.confirm(`确认删除供应商 ${row.name} 吗？`, '提示', { type: 'warning' })
    suppliers.value = suppliers.value.filter((item) => item.id !== row.id)
    ElMessage.success('供应商已删除')
  } catch (error) {
    // 用户取消
  }
}

const saveParams = () => {
  localStorage.setItem(PARAMS_STORAGE_KEY, JSON.stringify(sysParams.value))
  ElMessage.success('设置已保存')
}

const resetParams = () => {
  sysParams.value = { ...defaultParams }
  localStorage.setItem(PARAMS_STORAGE_KEY, JSON.stringify(sysParams.value))
  ElMessage.info('已恢复默认设置')
}

watch(
  () => permissionStore.currentUserId,
  (value) => {
    selectedUserId.value = value
  },
  { immediate: true }
)

watch(editingRole, () => {
  syncEditablePermissions()
})

watch(
  () => permissionStore.rolePermissions,
  () => {
    syncEditablePermissions()
  },
  { deep: true }
)

onMounted(async () => {
  try {
    await permissionStore.initialize()
  } catch (error) {
    ElMessage.error('加载权限数据失败')
  }

  const raw = localStorage.getItem(PARAMS_STORAGE_KEY)
  if (raw) {
    try {
      const parsed = JSON.parse(raw)
      sysParams.value = {
        ...defaultParams,
        ...parsed
      }
    } catch (error) {
      localStorage.removeItem(PARAMS_STORAGE_KEY)
    }
  }

  syncEditablePermissions()
})
</script>

<style scoped>
.settings-page { padding: 0; }
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.page-title { font-size: 20px; font-weight: 600; color: #303133; }
.settings-card { border-radius: 12px; }
.section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; font-size: 16px; font-weight: 600; color: #303133; }
.param-form { max-width: 700px; }
.param-hint { margin-left: 12px; font-size: 12px; color: #c0c4cc; }

.permission-card {
  min-height: 480px;
}

.permission-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.permission-path {
  margin-left: 6px;
  color: #909399;
  font-family: monospace;
  font-size: 12px;
}

.permission-actions {
  margin-top: 16px;
  display: flex;
  gap: 10px;
}

.route-tag {
  margin-right: 6px;
  margin-bottom: 4px;
}
</style>
