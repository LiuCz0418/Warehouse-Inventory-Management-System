<template>
  <div class="login-page">
    <div class="bg-shape shape-a"></div>
    <div class="bg-shape shape-b"></div>

    <el-card class="login-card" shadow="hover">
      <div class="brand-block">
        <el-icon :size="34" color="#1f6feb"><Box /></el-icon>
        <h2>仓库库存管理系统</h2>
        <p>权限登录</p>
      </div>

      <el-form ref="formRef" :model="form" :rules="rules" label-position="top" @keyup.enter="handleLogin">
        <el-form-item label="账号" prop="username">
          <el-input v-model="form.username" placeholder="请输入账号" clearable>
            <template #prefix><el-icon><User /></el-icon></template>
          </el-input>
        </el-form-item>

        <el-form-item label="密码" prop="password">
          <el-input v-model="form.password" type="password" show-password placeholder="请输入密码">
            <template #prefix><el-icon><Lock /></el-icon></template>
          </el-input>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" class="login-btn" :loading="submitting" @click="handleLogin">
            登录系统
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { usePermissionStore } from '@/stores/permission'

const route = useRoute()
const router = useRouter()
const permissionStore = usePermissionStore()

const formRef = ref(null)
const submitting = ref(false)
const form = ref({
  username: '',
  password: ''
})

const rules = {
  username: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }]
}

const handleLogin = async () => {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  submitting.value = true
  try {
    const result = await permissionStore.login(form.value.username, form.value.password)
    if (!result.ok) {
      ElMessage.error(result.message)
      return
    }

    ElMessage.success(`欢迎回来，${result.user.realName}`)

    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : ''
    if (redirect && permissionStore.hasRouteAccess(redirect)) {
      await router.replace(redirect)
      return
    }

    await router.replace(permissionStore.getFirstPath())
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.login-page {
  position: relative;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: linear-gradient(150deg, #eef5ff 0%, #f7fbff 45%, #eff8f2 100%);
  overflow: hidden;
}

.bg-shape {
  position: absolute;
  border-radius: 50%;
  filter: blur(0.5px);
  opacity: 0.25;
}

.shape-a {
  width: 420px;
  height: 420px;
  background: #7ec8ff;
  top: -120px;
  left: -80px;
}

.shape-b {
  width: 360px;
  height: 360px;
  background: #8ddfb2;
  right: -70px;
  bottom: -120px;
}

.login-card {
  position: relative;
  width: 420px;
  max-width: 100%;
  border-radius: 16px;
  border: none;
  z-index: 1;
}

.brand-block {
  text-align: center;
  margin-bottom: 18px;
}

.brand-block h2 {
  margin: 10px 0 6px;
  font-size: 24px;
  color: #1f2937;
}

.brand-block p {
  margin: 0;
  color: #6b7280;
  font-size: 14px;
}

.login-btn {
  width: 100%;
}
</style>
