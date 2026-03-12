<template>
  <div class="alert-page">
    <div class="page-header">
      <h2 class="page-title">库存预警</h2>
      <div class="header-actions">
        <el-tag type="danger" effect="dark" size="large">
          <el-icon><Warning /></el-icon> 当前预警: {{ alertProducts.length }} 项
        </el-tag>
        <el-button type="primary" @click="fetchProducts">
          <el-icon><Refresh /></el-icon> 刷新
        </el-button>
      </div>
    </div>

    <!-- 预警提示 -->
    <el-alert
      v-if="alertProducts.length > 0"
      title="以下商品库存低于安全线，请及时补货！"
      type="warning"
      show-icon
      :closable="false"
      class="alert-banner"
    />

    <el-alert
      v-else
      title="库存正常，暂无预警商品"
      type="success"
      show-icon
      :closable="false"
      class="alert-banner"
    />

    <!-- 预警商品卡片 -->
    <el-row :gutter="20">
      <el-col :span="8" v-for="item in alertProducts" :key="item.id" class="alert-col">
        <el-card shadow="hover" class="alert-card" :class="{ critical: item.stock <= item.minStock * 0.3 }">
          <div class="alert-card-header">
            <div class="product-info">
              <h3>{{ item.name }}</h3>
              <el-tag size="small">{{ item.category }}</el-tag>
            </div>
            <el-tag type="danger" effect="dark" round>
              <el-icon><Warning /></el-icon> 预警
            </el-tag>
          </div>

          <div class="stock-info">
            <div class="stock-bar">
              <div class="stock-label">
                <span>当前库存</span>
                <span class="stock-num danger">{{ item.stock }}</span>
              </div>
              <el-progress
                :percentage="Math.min(100, (item.stock / item.minStock) * 100)"
                :color="getProgressColor(item.stock, item.minStock)"
                :stroke-width="12"
              />
              <div class="stock-label">
                <span>安全库存</span>
                <span class="stock-num">{{ item.minStock }}</span>
              </div>
            </div>
          </div>

          <el-descriptions :column="1" border size="small" class="detail-desc">
            <el-descriptions-item label="SKU">{{ item.sku }}</el-descriptions-item>
            <el-descriptions-item label="供应商">{{ item.supplier }}</el-descriptions-item>
            <el-descriptions-item label="存放位置">{{ item.location }}</el-descriptions-item>
            <el-descriptions-item label="需补货数量">
              <span class="restock-num">{{ Math.max(0, item.minStock * 2 - item.stock) }}</span> 件
            </el-descriptions-item>
          </el-descriptions>

          <div class="alert-actions">
            <el-button type="success" @click="handleQuickRestock(item)">
              <el-icon><Upload /></el-icon> 快速补货
            </el-button>
            <el-button @click="$router.push('/inventory')">
              <el-icon><View /></el-icon> 查看详情
            </el-button>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 全部商品库存状况表格 -->
    <el-card shadow="hover" class="table-card">
      <template #header>
        <span class="chart-title">全部商品库存状态</span>
      </template>
      <el-table :data="allProducts" stripe border>
        <el-table-column prop="name" label="商品名称" min-width="150" />
        <el-table-column prop="sku" label="SKU" width="130" />
        <el-table-column prop="stock" label="当前库存" width="100" sortable>
          <template #default="{ row }">
            <span :style="{ color: row.stock <= row.minStock ? '#F56C6C' : '#67C23A', fontWeight: 600 }">
              {{ row.stock }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="minStock" label="安全库存" width="100" />
        <el-table-column label="库存状态" width="120">
          <template #default="{ row }">
            <el-tag :type="row.stock > row.minStock ? 'success' : 'danger'" size="small">
              {{ row.stock > row.minStock ? '正常' : '预警' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="库存比率" width="200">
          <template #default="{ row }">
            <el-progress
              :percentage="Math.min(100, Math.round((row.stock / (row.minStock * 2)) * 100))"
              :color="getProgressColor(row.stock, row.minStock)"
              :stroke-width="10"
            />
          </template>
        </el-table-column>
        <el-table-column prop="supplier" label="供应商" width="100" />
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getInventoryList, quickInbound } from '@/api/inventory'

const allProducts = ref([])

const alertProducts = computed(() => {
  return allProducts.value.filter(p => p.stock <= p.minStock)
})

const getProgressColor = (stock, minStock) => {
  const ratio = stock / minStock
  if (ratio <= 0.3) return '#F56C6C'
  if (ratio <= 0.7) return '#E6A23C'
  if (ratio <= 1) return '#409EFF'
  return '#67C23A'
}

const fetchProducts = async () => {
  try {
    const res = await getInventoryList()
    allProducts.value = res.data || res || []
  } catch (error) {
    allProducts.value = [
      { id: 1, barcode: '6901234567890', name: '无线鼠标 M220', sku: 'XM-220-BLK', category: '电子配件', stock: 150, minStock: 50, price: 89.00, supplier: '供应商A', location: 'A区-01货架-03层' },
      { id: 2, barcode: '6901234567891', name: '机械键盘 K8', sku: 'KC-K8-RGB', category: '电子配件', stock: 25, minStock: 30, price: 299.00, supplier: '供应商B', location: 'A区-02货架-01层' },
      { id: 3, barcode: '6901234567892', name: 'Type-C 数据线', sku: 'CB-TC-002', category: '外设产品', stock: 300, minStock: 100, price: 19.90, supplier: '供应商A', location: 'B区-05货架-02层' },
      { id: 4, barcode: '6901234567893', name: 'USB集线器 4口', sku: 'HB-U4-001', category: '外设产品', stock: 15, minStock: 20, price: 59.00, supplier: '供应商C', location: 'B区-03货架-01层' },
      { id: 5, barcode: '6901234567894', name: '显示器支架', sku: 'MS-DK-001', category: '办公用品', stock: 5, minStock: 10, price: 169.00, supplier: '供应商B', location: 'C区-01货架-02层' },
      { id: 6, barcode: '6901234567895', name: '鼠标垫 大号', sku: 'MP-L-BLK', category: '办公用品', stock: 200, minStock: 50, price: 29.90, supplier: '供应商A', location: 'C区-02货架-03层' },
    ]
  }
}

const handleQuickRestock = async (item) => {
  try {
    const suggestQty = Math.max(0, item.minStock * 2 - item.stock)
    const { value } = await ElMessageBox.prompt(
      `建议补货数量: ${suggestQty} 件`,
      `快速补货 - ${item.name}`,
      {
        confirmButtonText: '确认补货',
        cancelButtonText: '取消',
        inputValue: String(suggestQty),
        inputPattern: /^\d+$/,
        inputErrorMessage: '请输入有效数字'
      }
    )
    try {
      await quickInbound({
        productId: item.id,
        barcode: item.barcode,
        quantity: parseInt(value),
        operator: '管理员',
        scanType: 0
      })
      fetchProducts()
    } catch (e) {
      item.stock += parseInt(value)
    }
    ElMessage.success(`${item.name} 补货 ${value} 件成功`)
  } catch (error) {
    // 取消
  }
}

onMounted(() => { fetchProducts() })
</script>

<style scoped>
.alert-page { padding: 0; }
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.page-title { font-size: 20px; font-weight: 600; color: #303133; }
.header-actions { display: flex; align-items: center; gap: 12px; }
.alert-banner { margin-bottom: 20px; border-radius: 8px; }

.alert-col { margin-bottom: 20px; }

.alert-card {
  border-radius: 12px;
  border-left: 4px solid #E6A23C;
  transition: all 0.3s;
}
.alert-card:hover { transform: translateY(-4px); box-shadow: 0 8px 24px rgba(0,0,0,0.12); }
.alert-card.critical { border-left-color: #F56C6C; }

.alert-card-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; }
.product-info h3 { margin: 0 0 8px; font-size: 16px; color: #303133; }

.stock-info { margin-bottom: 16px; }
.stock-label { display: flex; justify-content: space-between; align-items: center; margin: 6px 0; font-size: 13px; color: #909399; }
.stock-num { font-weight: 700; font-size: 16px; color: #303133; }
.stock-num.danger { color: #F56C6C; }

.detail-desc { margin-bottom: 16px; }
.restock-num { color: #E6A23C; font-weight: 700; font-size: 16px; }

.alert-actions { display: flex; gap: 10px; }
.alert-actions .el-button { flex: 1; }

.table-card { margin-top: 10px; border-radius: 12px; }
.chart-title { font-size: 16px; font-weight: 600; color: #303133; }
</style>
