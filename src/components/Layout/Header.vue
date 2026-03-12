<template>
  <div class="header-bar">
    <div class="header-left">
      <el-breadcrumb separator="/">
        <el-breadcrumb-item :to="{ path: '/' }">首页</el-breadcrumb-item>
        <el-breadcrumb-item>{{ currentPageTitle }}</el-breadcrumb-item>
      </el-breadcrumb>
    </div>
    <div class="header-right">
      <el-button type="primary" @click="$emit('open-scanner')">
        <el-icon><Camera /></el-icon>
        扫码录入
      </el-button>
      <el-avatar :size="32" style="background-color: #409EFF;">
        <el-icon><User /></el-icon>
      </el-avatar>
      <span class="username">管理员</span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

defineEmits(['open-scanner'])

const route = useRoute()
const currentPageTitle = computed(() => route.meta?.title || '工作台')
</script>

<style scoped>
.header-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  height: 100%;
}

.header-left {
  display: flex;
  align-items: center;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.username {
  font-size: 14px;
  color: #606266;
  font-weight: 500;
}
</style>
