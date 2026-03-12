<template>
  <div class="sidebar">
    <el-menu
      :default-active="activeMenu"
      background-color="#304156"
      text-color="#bfcbd9"
      active-text-color="#409EFF"
      router
    >
      <el-menu-item index="/dashboard">
        <el-icon><Odometer /></el-icon>
        <span>工作台</span>
      </el-menu-item>
      <el-menu-item index="/inventory">
        <el-icon><Goods /></el-icon>
        <span>库存管理</span>
      </el-menu-item>
      <el-menu-item index="/records">
        <el-icon><List /></el-icon>
        <span>出入库记录</span>
      </el-menu-item>
      <el-menu-item index="/alert">
        <el-icon><Warning /></el-icon>
        <span>库存预警</span>
      </el-menu-item>
      <el-menu-item index="/settings">
        <el-icon><Setting /></el-icon>
        <span>系统设置</span>
      </el-menu-item>
    </el-menu>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const activeMenu = computed(() => route.path)
</script>

<style scoped>
.sidebar {
  height: 100%;
}

.sidebar .el-menu {
  border-right: none;
  height: 100%;
}
</style>
