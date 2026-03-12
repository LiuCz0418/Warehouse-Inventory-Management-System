<template>
  <div class="records-page">
    <div class="page-header">
      <h2 class="page-title">出入库记录</h2>
      <el-button type="primary" @click="fetchRecords">
        <el-icon><Refresh /></el-icon> 刷新
      </el-button>
    </div>

    <!-- 搜索区域 -->
    <el-card shadow="hover" class="search-card">
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="操作类型">
          <el-select v-model="searchForm.type" placeholder="全部" clearable style="width: 120px">
            <el-option label="入库" :value="1" />
            <el-option label="出库" :value="2" />
          </el-select>
        </el-form-item>
        <el-form-item label="商品名称">
          <el-input v-model="searchForm.productName" placeholder="请输入商品名称" clearable style="width: 180px" />
        </el-form-item>
        <el-form-item label="操作员">
          <el-input v-model="searchForm.operator" placeholder="请输入操作员" clearable style="width: 140px" />
        </el-form-item>
        <el-form-item label="日期范围">
          <el-date-picker
            v-model="searchForm.dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            style="width: 260px"
            value-format="YYYY-MM-DD"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch"><el-icon><Search /></el-icon> 搜索</el-button>
          <el-button @click="handleReset"><el-icon><Refresh /></el-icon> 重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 数据表格 -->
    <el-card shadow="hover" class="table-card">
      <el-table :data="pagedRecords" stripe border style="width: 100%" v-loading="loading">
        <el-table-column type="index" label="#" width="50" />
        <el-table-column prop="createdAt" label="操作时间" width="180" sortable>
          <template #default="{ row }">
            {{ formatDate(row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column prop="type" label="类型" width="90">
          <template #default="{ row }">
            <el-tag :type="row.type === 1 ? 'success' : 'danger'" effect="dark" size="small">
              {{ row.type === 1 ? '入库' : '出库' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="productName" label="商品名称" min-width="150" />
        <el-table-column prop="sku" label="SKU" width="130" />
        <el-table-column prop="quantity" label="操作数量" width="110">
          <template #default="{ row }">
            <span :class="row.type === 1 ? 'text-success' : 'text-danger'" style="font-size: 15px; font-weight: 600">
              {{ row.type === 1 ? '+' : '-' }}{{ row.quantity }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="beforeStock" label="变更前库存" width="110" />
        <el-table-column prop="afterStock" label="变更后库存" width="110" />
        <el-table-column prop="operator" label="操作员" width="100" />
        <el-table-column prop="scanType" label="录入方式" width="100">
          <template #default="{ row }">
            <el-tag :type="row.scanType === 1 ? 'warning' : 'info'" size="small">
              {{ row.scanType === 1 ? '扫码' : '手动' }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-wrap">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="filteredRecords.length"
          layout="total, sizes, prev, pager, next, jumper"
          background
        />
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import dayjs from 'dayjs'
import { getStockRecords } from '@/api/inventory'

const loading = ref(false)
const records = ref([])
const currentPage = ref(1)
const pageSize = ref(20)
const searchForm = ref({
  type: '',
  productName: '',
  operator: '',
  dateRange: null
})

const formatDate = (dateStr) => dayjs(dateStr).format('YYYY-MM-DD HH:mm:ss')

const filteredRecords = computed(() => {
  let list = records.value
  if (searchForm.value.type) {
    list = list.filter(r => r.type === searchForm.value.type)
  }
  if (searchForm.value.productName) {
    list = list.filter(r => r.productName.includes(searchForm.value.productName))
  }
  if (searchForm.value.operator) {
    list = list.filter(r => r.operator.includes(searchForm.value.operator))
  }
  if (searchForm.value.dateRange && searchForm.value.dateRange.length === 2) {
    const [start, end] = searchForm.value.dateRange
    list = list.filter(r => {
      const d = dayjs(r.createdAt).format('YYYY-MM-DD')
      return d >= start && d <= end
    })
  }
  return list
})

const pagedRecords = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  const end = start + pageSize.value
  return filteredRecords.value.slice(start, end)
})

watch([filteredRecords, pageSize], () => {
  const maxPage = Math.max(1, Math.ceil(filteredRecords.value.length / pageSize.value))
  if (currentPage.value > maxPage) {
    currentPage.value = maxPage
  }
})

const fetchRecords = async () => {
  loading.value = true
  try {
    const res = await getStockRecords()
    records.value = res.data || res || []
  } catch (error) {
    // 模拟数据
    const mockRecords = []
    const products = [
      { name: '无线鼠标 M220', sku: 'XM-220-BLK' },
      { name: '机械键盘 K8', sku: 'KC-K8-RGB' },
      { name: 'Type-C 数据线', sku: 'CB-TC-002' },
      { name: 'USB集线器 4口', sku: 'HB-U4-001' }
    ]
    const operators = ['管理员', '张三', '李四']
    for (let i = 0; i < 30; i++) {
      const p = products[Math.floor(Math.random() * products.length)]
      const type = Math.random() > 0.5 ? 1 : 2
      const qty = Math.floor(Math.random() * 50) + 1
      const beforeStock = Math.floor(Math.random() * 200) + 50
      mockRecords.push({
        id: i + 1,
        createdAt: new Date(Date.now() - i * 3600000 * Math.random() * 24).toISOString(),
        type,
        productName: p.name,
        sku: p.sku,
        quantity: qty,
        beforeStock,
        afterStock: type === 1 ? beforeStock + qty : Math.max(0, beforeStock - qty),
        operator: operators[Math.floor(Math.random() * operators.length)],
        scanType: Math.random() > 0.5 ? 1 : 0
      })
    }
    records.value = mockRecords
  } finally {
    loading.value = false
  }
}

const handleSearch = () => { currentPage.value = 1 }
const handleReset = () => {
  searchForm.value = { type: '', productName: '', operator: '', dateRange: null }
  currentPage.value = 1
}

onMounted(() => { fetchRecords() })
</script>

<style scoped>
.records-page { padding: 0; }
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.page-title { font-size: 20px; font-weight: 600; color: #303133; }
.search-card { margin-bottom: 20px; border-radius: 12px; }
.search-form .el-form-item { margin-bottom: 0; }
.table-card { border-radius: 12px; }
.pagination-wrap { display: flex; justify-content: flex-end; padding-top: 20px; }
.text-success { color: #67C23A; }
.text-danger { color: #F56C6C; }
</style>
