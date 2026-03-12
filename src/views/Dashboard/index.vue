<template>
  <div class="dashboard">
    <!-- 统计卡片 -->
    <el-row :gutter="20" class="stat-row">
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card card-blue">
          <div class="card-inner">
            <div class="card-info">
              <div class="stat-label">总库存数量</div>
              <div class="stat-value">{{ stats.totalStock.toLocaleString() }}</div>
              <div class="stat-desc">实时库存总量</div>
            </div>
            <div class="card-icon blue">
              <el-icon :size="40"><Box /></el-icon>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card card-green">
          <div class="card-inner">
            <div class="card-info">
              <div class="stat-label">总库存金额</div>
              <div class="stat-value">¥{{ formatMoney(stats.totalValue) }}</div>
              <div class="stat-desc">库存总价值</div>
            </div>
            <div class="card-icon green">
              <el-icon :size="40"><Wallet /></el-icon>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card card-orange">
          <div class="card-inner">
            <div class="card-info">
              <div class="stat-label">今日出入库</div>
              <div class="stat-value">
                <span class="inbound">↑{{ stats.todayInbound }}</span>
                <span class="divider">/</span>
                <span class="outbound">↓{{ stats.todayOutbound }}</span>
              </div>
              <div class="stat-desc">入库 / 出库单数</div>
            </div>
            <div class="card-icon orange">
              <el-icon :size="40"><Sort /></el-icon>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card card-red">
          <div class="card-inner">
            <div class="card-info">
              <div class="stat-label">库存预警</div>
              <div class="stat-value warning-value">{{ stats.alertProducts }}</div>
              <div class="stat-desc">低库存商品数</div>
            </div>
            <div class="card-icon red">
              <el-icon :size="40"><Warning /></el-icon>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 图表区域 -->
    <el-row :gutter="20" class="chart-row">
      <el-col :span="16">
        <el-card shadow="hover">
          <template #header>
            <div class="chart-header">
              <span class="chart-title">近30天出入库流量趋势</span>
              <el-radio-group v-model="trendRange" size="small">
                <el-radio-button label="7">7天</el-radio-button>
                <el-radio-button label="30">30天</el-radio-button>
              </el-radio-group>
            </div>
          </template>
          <div ref="trendChartRef" class="chart-container"></div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="hover">
          <template #header>
            <span class="chart-title">库存分类占比</span>
          </template>
          <div ref="pieChartRef" class="chart-container"></div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 最新流水记录 -->
    <el-card shadow="hover" class="record-card">
      <template #header>
        <div class="chart-header">
          <span class="chart-title">最新库存流水</span>
          <el-button type="primary" link @click="$router.push('/records')">
            查看更多 <el-icon><ArrowRight /></el-icon>
          </el-button>
        </div>
      </template>
      <el-table :data="recentRecords" stripe style="width: 100%" max-height="400">
        <el-table-column prop="createdAt" label="时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column prop="type" label="类型" width="100">
          <template #default="{ row }">
            <el-tag :type="row.type === 1 ? 'success' : 'danger'" effect="dark" size="small">
              {{ row.type === 1 ? '入库' : '出库' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="productName" label="商品名称" min-width="150" />
        <el-table-column prop="sku" label="SKU" width="140" />
        <el-table-column prop="quantity" label="数量" width="120">
          <template #default="{ row }">
            <span :class="row.type === 1 ? 'text-success' : 'text-danger'">
              {{ row.type === 1 ? '+' : '-' }}{{ row.quantity }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="afterStock" label="变更后库存" width="120" />
        <el-table-column prop="operator" label="操作员" width="100" />
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import * as echarts from 'echarts'
import dayjs from 'dayjs'
import { getStatistics, getStockRecords, getCategoryStats, getTrendData } from '@/api/inventory'

const stats = ref({
  totalStock: 0,
  totalValue: 0,
  todayInbound: 0,
  todayOutbound: 0,
  alertProducts: 0
})
const recentRecords = ref([])
const trendRange = ref('30')
const trendChartRef = ref(null)
const pieChartRef = ref(null)

let trendChart = null
let pieChart = null

const formatMoney = (val) => {
  if (!val) return '0.00'
  return Number(val).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const formatDate = (dateStr) => {
  return dayjs(dateStr).format('YYYY-MM-DD HH:mm:ss')
}

const getFallbackTrendData = (days = 30) => {
  const dates = []
  const inbound = []
  const outbound = []

  for (let i = days - 1; i >= 0; i -= 1) {
    dates.push(dayjs().subtract(i, 'day').format('MM-DD'))
    inbound.push(Math.floor(Math.random() * 50) + 10)
    outbound.push(Math.floor(Math.random() * 40) + 5)
  }

  return { dates, inbound, outbound }
}

const getFallbackCategoryData = () => {
  return [
    { value: 320, name: '电子配件' },
    { value: 180, name: '外设产品' },
    { value: 150, name: '办公用品' },
    { value: 90, name: '生活用品' },
    { value: 60, name: '食品饮料' },
    { value: 40, name: '其他' }
  ]
}

const getFallbackRecentRecords = () => {
  return [
    { id: 1, createdAt: new Date().toISOString(), type: 1, productName: '无线鼠标 M220', sku: 'XM-220-BLK', quantity: 50, beforeStock: 100, afterStock: 150, operator: '管理员' },
    { id: 2, createdAt: new Date(Date.now() - 3600000).toISOString(), type: 2, productName: '机械键盘 K8', sku: 'KC-K8-RGB', quantity: 10, beforeStock: 55, afterStock: 45, operator: '管理员' },
    { id: 3, createdAt: new Date(Date.now() - 7200000).toISOString(), type: 1, productName: 'Type-C 数据线', sku: 'CB-TC-002', quantity: 100, beforeStock: 200, afterStock: 300, operator: '管理员' },
    { id: 4, createdAt: new Date(Date.now() - 10800000).toISOString(), type: 2, productName: '无线鼠标 M220', sku: 'XM-220-BLK', quantity: 20, beforeStock: 170, afterStock: 150, operator: '张三' },
    { id: 5, createdAt: new Date(Date.now() - 14400000).toISOString(), type: 1, productName: '机械键盘 K8', sku: 'KC-K8-RGB', quantity: 30, beforeStock: 25, afterStock: 55, operator: '管理员' },
  ]
}

// 初始化趋势图
const initTrendChart = (chartData, days = 30) => {
  if (!trendChartRef.value) return

  if (trendChart) trendChart.dispose()
  trendChart = echarts.init(trendChartRef.value)

  const fallback = getFallbackTrendData(days)
  const dates = Array.isArray(chartData?.dates) && chartData.dates.length > 0 ? chartData.dates : fallback.dates
  const inboundData = Array.isArray(chartData?.inbound) && chartData.inbound.length > 0
    ? chartData.inbound.map((item) => Number(item || 0))
    : fallback.inbound
  const outboundData = Array.isArray(chartData?.outbound) && chartData.outbound.length > 0
    ? chartData.outbound.map((item) => Number(item || 0))
    : fallback.outbound

  trendChart.setOption({
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' }
    },
    legend: {
      data: ['入库', '出库'],
      top: 0
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: dates,
      axisLabel: {
        rotate: dates.length > 15 ? 45 : 0,
        fontSize: 11
      }
    },
    yAxis: {
      type: 'value',
      name: '数量'
    },
    series: [
      {
        name: '入库',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        lineStyle: { width: 3, color: '#67C23A' },
        itemStyle: { color: '#67C23A' },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(103, 194, 58, 0.3)' },
            { offset: 1, color: 'rgba(103, 194, 58, 0.05)' }
          ])
        },
        data: inboundData
      },
      {
        name: '出库',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        lineStyle: { width: 3, color: '#F56C6C' },
        itemStyle: { color: '#F56C6C' },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(245, 108, 108, 0.3)' },
            { offset: 1, color: 'rgba(245, 108, 108, 0.05)' }
          ])
        },
        data: outboundData
      }
    ]
  })
}

// 初始化饼图
const initPieChart = (categoryData = []) => {
  if (!pieChartRef.value) return

  if (pieChart) pieChart.dispose()
  pieChart = echarts.init(pieChartRef.value)

  const pieData = categoryData.length > 0
    ? categoryData.map((item) => ({ name: item.name, value: Number(item.value || 0) }))
    : getFallbackCategoryData()

  pieChart.setOption({
    tooltip: {
      trigger: 'item',
      formatter: '{b}: {c} ({d}%)'
    },
    legend: {
      orient: 'vertical',
      right: '5%',
      top: 'center',
      itemWidth: 12,
      itemHeight: 12,
      textStyle: { fontSize: 12 }
    },
    series: [
      {
        name: '库存分类',
        type: 'pie',
        radius: ['40%', '70%'],
        center: ['35%', '50%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 6,
          borderColor: '#fff',
          borderWidth: 2
        },
        label: {
          show: false,
          position: 'center'
        },
        emphasis: {
          label: {
            show: true,
            fontSize: 16,
            fontWeight: 'bold'
          }
        },
        labelLine: { show: false },
        data: pieData,
        color: ['#409EFF', '#67C23A', '#E6A23C', '#F56C6C', '#909399', '#b37feb']
      }
    ]
  })
}

const fetchSummary = async () => {
  try {
    const res = await getStatistics()
    if (res.data) {
      stats.value = res.data
    }
  } catch (error) {
    // 使用模拟数据
    stats.value = {
      totalStock: 495,
      totalValue: 33465.00,
      todayInbound: 5,
      todayOutbound: 3,
      alertProducts: 1
    }
  }
}

const fetchRecentRecords = async () => {
  try {
    const res = await getStockRecords({ limit: 10 })
    recentRecords.value = (res.data || []).slice(0, 10)
  } catch (error) {
    recentRecords.value = getFallbackRecentRecords()
  }
}

const fetchTrend = async (days = 30) => {
  try {
    const res = await getTrendData({ days })
    initTrendChart(res.data || {}, days)
  } catch (error) {
    initTrendChart(getFallbackTrendData(days), days)
  }
}

const fetchCategory = async () => {
  try {
    const res = await getCategoryStats()
    initPieChart(res.data || [])
  } catch (error) {
    initPieChart(getFallbackCategoryData())
  }
}

watch(trendRange, (val) => {
  fetchTrend(parseInt(val, 10))
})

// 窗口resize处理
const handleResize = () => {
  trendChart?.resize()
  pieChart?.resize()
}

onMounted(async () => {
  await Promise.all([fetchSummary(), fetchRecentRecords()])
  await Promise.all([fetchTrend(parseInt(trendRange.value, 10)), fetchCategory()])
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  trendChart?.dispose()
  pieChart?.dispose()
  window.removeEventListener('resize', handleResize)
})
</script>

<style scoped>
.dashboard {
  padding: 0;
}

.stat-row {
  margin-bottom: 20px;
}

.stat-card {
  border-radius: 12px;
  border: none;
  overflow: hidden;
}

.card-inner {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-info {
  flex: 1;
}

.stat-label {
  font-size: 14px;
  color: #909399;
  margin-bottom: 8px;
}

.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: #303133;
  margin-bottom: 6px;
}

.stat-desc {
  font-size: 12px;
  color: #c0c4cc;
}

.card-icon {
  width: 64px;
  height: 64px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
}

.card-icon.blue {
  background: linear-gradient(135deg, #409EFF, #79bbff);
}

.card-icon.green {
  background: linear-gradient(135deg, #67C23A, #95d475);
}

.card-icon.orange {
  background: linear-gradient(135deg, #E6A23C, #eebe77);
}

.card-icon.red {
  background: linear-gradient(135deg, #F56C6C, #fab6b6);
}

.inbound {
  color: #67C23A;
  font-size: 24px;
}

.outbound {
  color: #F56C6C;
  font-size: 24px;
}

.divider {
  color: #dcdfe6;
  margin: 0 6px;
  font-size: 20px;
}

.warning-value {
  color: #F56C6C !important;
}

.chart-row {
  margin-bottom: 20px;
}

.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.chart-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.chart-container {
  width: 100%;
  height: 350px;
}

.record-card {
  border-radius: 12px;
}

.text-success {
  color: #67C23A;
  font-weight: 600;
  font-size: 15px;
}

.text-danger {
  color: #F56C6C;
  font-weight: 600;
  font-size: 15px;
}
</style>
