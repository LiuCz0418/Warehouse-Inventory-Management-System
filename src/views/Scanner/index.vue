<template>
  <div class="scanner-page">
    <div class="page-header">
      <h2 class="page-title">扫码录入</h2>
    </div>

    <el-row :gutter="20">
      <el-col :span="16">
        <el-card shadow="hover" class="scanner-main-card">
          <BarcodeScanner
            @scan-success="handleScanSuccess"
            @close="() => {}"
          />
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="hover" class="history-card">
          <template #header>
            <div class="card-header">
              <span class="chart-title">扫描历史</span>
              <el-button type="danger" link size="small" @click="scanHistory = []">
                <el-icon><Delete /></el-icon> 清空
              </el-button>
            </div>
          </template>
          <div v-if="scanHistory.length === 0" class="empty-state">
            <el-empty description="暂无扫描记录" :image-size="80" />
          </div>
          <el-timeline v-else>
            <el-timeline-item
              v-for="(item, index) in scanHistory"
              :key="index"
              :color="'#67C23A'"
              :timestamp="item.time"
              placement="top"
            >
              <el-card shadow="never" class="history-item">
                <h4>{{ item.name }}</h4>
                <p class="barcode-text">{{ item.barcode }}</p>
                <p class="stock-text">库存: {{ item.stock }} 件</p>
              </el-card>
            </el-timeline-item>
          </el-timeline>
        </el-card>

        <!-- 使用说明 -->
        <el-card shadow="hover" class="tips-card">
          <template #header>
            <span class="chart-title">使用说明</span>
          </template>
          <div class="tips-content">
            <div class="tip-item">
              <el-icon color="#409EFF"><Camera /></el-icon>
              <span>点击「开启扫描」启动摄像头</span>
            </div>
            <div class="tip-item">
              <el-icon color="#67C23A"><Aim /></el-icon>
              <span>将条形码对准绿色扫描框</span>
            </div>
            <div class="tip-item">
              <el-icon color="#E6A23C"><Bell /></el-icon>
              <span>听到提示音表示识别成功</span>
            </div>
            <div class="tip-item">
              <el-icon color="#F56C6C"><Sort /></el-icon>
              <span>可快速进行出入库操作</span>
            </div>
          </div>
          <el-divider />
          <p class="tip-footer">支持格式: EAN-13, EAN-8, Code128, Code39, UPC-A, UPC-E</p>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import dayjs from 'dayjs'
import BarcodeScanner from '@/components/BarcodeScanner/BarcodeScanner.vue'

const scanHistory = ref([])

const handleScanSuccess = (result) => {
  scanHistory.value.unshift({
    barcode: result.barcode,
    name: result.name,
    stock: result.stock,
    time: dayjs().format('HH:mm:ss')
  })
  // 保留最近20条记录
  if (scanHistory.value.length > 20) {
    scanHistory.value = scanHistory.value.slice(0, 20)
  }
}
</script>

<style scoped>
.scanner-page { padding: 0; }
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.page-title { font-size: 20px; font-weight: 600; color: #303133; }
.scanner-main-card { border-radius: 12px; }

.history-card { border-radius: 12px; margin-bottom: 20px; max-height: 400px; overflow-y: auto; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
.chart-title { font-size: 16px; font-weight: 600; color: #303133; }
.empty-state { padding: 20px 0; }

.history-item { border: none; }
.history-item h4 { margin: 0 0 4px; font-size: 14px; color: #303133; }
.barcode-text { margin: 0; font-size: 12px; color: #909399; font-family: monospace; }
.stock-text { margin: 4px 0 0; font-size: 12px; color: #67C23A; }

.tips-card { border-radius: 12px; }
.tips-content { padding: 0; }
.tip-item { display: flex; align-items: center; gap: 10px; padding: 8px 0; font-size: 14px; color: #606266; }
.tip-footer { text-align: center; font-size: 12px; color: #c0c4cc; margin: 0; }
</style>
