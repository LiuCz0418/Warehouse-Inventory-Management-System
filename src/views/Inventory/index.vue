<template>
  <div class="inventory-page">
    <!-- 页面头部 -->
    <div class="page-header">
      <h2 class="page-title">库存管理</h2>
      <el-button type="primary" @click="handleAdd">
        <el-icon><Plus /></el-icon> 新增商品
      </el-button>
    </div>

    <!-- 搜索区域 -->
    <el-card shadow="hover" class="search-card">
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="商品名称">
          <el-input v-model="searchForm.name" placeholder="请输入商品名称" clearable style="width: 200px" />
        </el-form-item>
        <el-form-item label="SKU编码">
          <el-input v-model="searchForm.sku" placeholder="请输入SKU" clearable style="width: 160px" />
        </el-form-item>
        <el-form-item label="商品分类">
          <el-select v-model="searchForm.category" placeholder="全部" clearable style="width: 140px">
            <el-option v-for="cat in CATEGORIES" :key="cat.value" :label="cat.label" :value="cat.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="条形码">
          <el-input v-model="searchForm.barcode" placeholder="请输入条形码" clearable style="width: 180px" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch"><el-icon><Search /></el-icon> 搜索</el-button>
          <el-button @click="handleReset"><el-icon><Refresh /></el-icon> 重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 数据表格 -->
    <el-card shadow="hover" class="table-card">
      <el-table :data="pagedProducts" stripe border style="width: 100%" v-loading="loading">
        <el-table-column type="index" label="#" width="50" />
        <el-table-column prop="barcode" label="条形码" width="140" />
        <el-table-column prop="name" label="商品名称" min-width="150" show-overflow-tooltip />
        <el-table-column prop="sku" label="SKU编码" width="130" />
        <el-table-column prop="category" label="分类" width="100">
          <template #default="{ row }">
            <el-tag size="small">{{ row.category }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="stock" label="库存" width="100" sortable>
          <template #default="{ row }">
            <span :class="{ 'text-danger': row.stock <= row.minStock }">{{ row.stock }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="minStock" label="最低库存" width="90" />
        <el-table-column prop="price" label="单价(¥)" width="100" sortable>
          <template #default="{ row }">
            ¥{{ Number(row.price || 0).toFixed(2) }}
          </template>
        </el-table-column>
        <el-table-column prop="supplier" label="供应商" width="100" />
        <el-table-column prop="location" label="存放位置" width="150" show-overflow-tooltip />
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="handleEdit(row)">
              <el-icon><Edit /></el-icon> 编辑
            </el-button>
            <el-button type="success" link size="small" @click="handleInbound(row)">
              <el-icon><Upload /></el-icon> 入库
            </el-button>
            <el-button type="danger" link size="small" @click="handleDelete(row)">
              <el-icon><Delete /></el-icon> 删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination-wrap">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="filteredProducts.length"
          layout="total, sizes, prev, pager, next, jumper"
          background
        />
      </div>
    </el-card>

    <!-- 新增/编辑弹窗 -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑商品' : '新增商品'"
      width="650px"
      destroy-on-close
    >
      <ProductForm
        :product="currentProduct"
        :is-edit="isEdit"
        @submit="handleFormSubmit"
        @cancel="dialogVisible = false"
      />
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { CATEGORIES } from '@/utils/constants'
import { getInventoryList, addProduct, updateProduct, deleteProduct, quickInbound } from '@/api/inventory'
import ProductForm from './ProductForm.vue'

const loading = ref(false)
const products = ref([])
const searchForm = ref({
  name: '',
  sku: '',
  category: '',
  barcode: ''
})
const currentPage = ref(1)
const pageSize = ref(20)
const dialogVisible = ref(false)
const isEdit = ref(false)
const currentProduct = ref(null)

// 过滤后的产品列表
const filteredProducts = computed(() => {
  let list = products.value
  if (searchForm.value.name) {
    list = list.filter(p => p.name.includes(searchForm.value.name))
  }
  if (searchForm.value.sku) {
    list = list.filter(p => p.sku.includes(searchForm.value.sku))
  }
  if (searchForm.value.category) {
    list = list.filter(p => p.category === searchForm.value.category)
  }
  if (searchForm.value.barcode) {
    list = list.filter(p => p.barcode.includes(searchForm.value.barcode))
  }
  return list
})

const pagedProducts = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  const end = start + pageSize.value
  return filteredProducts.value.slice(start, end)
})

watch([filteredProducts, pageSize], () => {
  const maxPage = Math.max(1, Math.ceil(filteredProducts.value.length / pageSize.value))
  if (currentPage.value > maxPage) {
    currentPage.value = maxPage
  }
})

// 获取商品列表
const fetchProducts = async () => {
  loading.value = true
  try {
    const res = await getInventoryList()
    products.value = res.data || res || []
  } catch (error) {
    // 使用模拟数据
    products.value = [
      { id: 1, barcode: '6901234567890', name: '无线鼠标 M220', sku: 'XM-220-BLK', category: '电子配件', stock: 150, minStock: 50, price: 89.00, supplier: '供应商A', location: 'A区-01货架-03层' },
      { id: 2, barcode: '6901234567891', name: '机械键盘 K8', sku: 'KC-K8-RGB', category: '电子配件', stock: 45, minStock: 30, price: 299.00, supplier: '供应商B', location: 'A区-02货架-01层' },
      { id: 3, barcode: '6901234567892', name: 'Type-C 数据线', sku: 'CB-TC-002', category: '外设产品', stock: 300, minStock: 100, price: 19.90, supplier: '供应商A', location: 'B区-05货架-02层' },
      { id: 4, barcode: '6901234567893', name: 'USB集线器 4口', sku: 'HB-U4-001', category: '外设产品', stock: 80, minStock: 20, price: 59.00, supplier: '供应商C', location: 'B区-03货架-01层' },
      { id: 5, barcode: '6901234567894', name: '显示器支架', sku: 'MS-DK-001', category: '办公用品', stock: 25, minStock: 10, price: 169.00, supplier: '供应商B', location: 'C区-01货架-02层' },
      { id: 6, barcode: '6901234567895', name: '鼠标垫 大号', sku: 'MP-L-BLK', category: '办公用品', stock: 200, minStock: 50, price: 29.90, supplier: '供应商A', location: 'C区-02货架-03层' },
    ]
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  currentPage.value = 1
}

const handleReset = () => {
  searchForm.value = { name: '', sku: '', category: '', barcode: '' }
  currentPage.value = 1
}

const handleAdd = () => {
  isEdit.value = false
  currentProduct.value = null
  dialogVisible.value = true
}

const handleEdit = (row) => {
  isEdit.value = true
  currentProduct.value = { ...row }
  dialogVisible.value = true
}

const handleFormSubmit = async (formData) => {
  try {
    if (isEdit.value) {
      await updateProduct(formData.id, formData)
      ElMessage.success('更新成功')
    } else {
      await addProduct(formData)
      ElMessage.success('添加成功')
    }
    dialogVisible.value = false
    fetchProducts()
  } catch (error) {
    // 本地模拟操作
    if (isEdit.value) {
      const idx = products.value.findIndex(p => p.id === formData.id)
      if (idx > -1) products.value[idx] = { ...formData }
      ElMessage.success('更新成功')
    } else {
      formData.id = Date.now()
      products.value.unshift(formData)
      ElMessage.success('添加成功')
    }
    dialogVisible.value = false
  }
}

const handleInbound = async (row) => {
  try {
    const { value } = await ElMessageBox.prompt('请输入入库数量', '快速入库 - ' + row.name, {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      inputPattern: /^\d+$/,
      inputErrorMessage: '请输入有效数字'
    })
    try {
      await quickInbound({
        productId: row.id,
        barcode: row.barcode,
        quantity: parseInt(value),
        operator: '管理员',
        scanType: 0
      })
      fetchProducts()
    } catch (e) {
      row.stock += parseInt(value)
    }
    ElMessage.success(`${row.name} 入库 ${value} 件成功`)
  } catch (error) {
    // 用户取消
  }
}

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm(`确定删除商品 "${row.name}" 吗？`, '提示', {
      type: 'warning'
    })
    try {
      await deleteProduct(row.id)
    } catch (e) {
      // 本地删除
    }
    products.value = products.value.filter(p => p.id !== row.id)
    ElMessage.success('删除成功')
  } catch (error) {
    // 用户取消
  }
}

onMounted(() => {
  fetchProducts()
})
</script>

<style scoped>
.inventory-page {
  padding: 0;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.page-title {
  font-size: 20px;
  font-weight: 600;
  color: #303133;
}

.search-card {
  margin-bottom: 20px;
  border-radius: 12px;
}

.search-form .el-form-item {
  margin-bottom: 0;
}

.table-card {
  border-radius: 12px;
}

.pagination-wrap {
  display: flex;
  justify-content: flex-end;
  padding-top: 20px;
}

.text-danger {
  color: #F56C6C;
  font-weight: 600;
}
</style>
