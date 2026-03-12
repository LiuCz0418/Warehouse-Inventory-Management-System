<template>
  <el-form :model="form" :rules="rules" ref="formRef" label-width="100px" class="product-form">
    <el-row :gutter="20">
      <el-col :span="12">
        <el-form-item label="商品名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入商品名称" />
        </el-form-item>
      </el-col>
      <el-col :span="12">
        <el-form-item label="条形码" prop="barcode">
          <el-input v-model="form.barcode" placeholder="请输入条形码" />
        </el-form-item>
      </el-col>
    </el-row>
    <el-row :gutter="20">
      <el-col :span="12">
        <el-form-item label="SKU编码" prop="sku">
          <el-input v-model="form.sku" placeholder="请输入SKU编码" />
        </el-form-item>
      </el-col>
      <el-col :span="12">
        <el-form-item label="商品分类" prop="category">
          <el-select v-model="form.category" placeholder="请选择分类" style="width: 100%">
            <el-option v-for="cat in CATEGORIES" :key="cat.value" :label="cat.label" :value="cat.value" />
          </el-select>
        </el-form-item>
      </el-col>
    </el-row>
    <el-row :gutter="20">
      <el-col :span="12">
        <el-form-item label="单价" prop="price">
          <el-input-number v-model="form.price" :min="0" :precision="2" :step="1" style="width: 100%" />
        </el-form-item>
      </el-col>
      <el-col :span="12">
        <el-form-item label="初始库存" prop="stock">
          <el-input-number v-model="form.stock" :min="0" style="width: 100%" />
        </el-form-item>
      </el-col>
    </el-row>
    <el-row :gutter="20">
      <el-col :span="12">
        <el-form-item label="最低库存" prop="minStock">
          <el-input-number v-model="form.minStock" :min="0" style="width: 100%" />
        </el-form-item>
      </el-col>
      <el-col :span="12">
        <el-form-item label="供应商" prop="supplier">
          <el-select v-model="form.supplier" placeholder="请选择供应商" style="width: 100%">
            <el-option v-for="s in SUPPLIERS" :key="s" :label="s" :value="s" />
          </el-select>
        </el-form-item>
      </el-col>
    </el-row>
    <el-form-item label="存放位置" prop="location">
      <el-input v-model="form.location" placeholder="例: A区-01货架-03层" />
    </el-form-item>
    <el-form-item class="form-actions">
      <el-button type="primary" @click="handleSubmit">
        {{ isEdit ? '保存修改' : '确认添加' }}
      </el-button>
      <el-button @click="$emit('cancel')">取消</el-button>
    </el-form-item>
  </el-form>
</template>

<script setup>
import { ref, watch } from 'vue'
import { CATEGORIES, SUPPLIERS } from '@/utils/constants'

const props = defineProps({
  product: { type: Object, default: null },
  isEdit: { type: Boolean, default: false }
})

const emit = defineEmits(['submit', 'cancel'])
const formRef = ref(null)

const defaultForm = {
  name: '',
  barcode: '',
  sku: '',
  category: '',
  price: 0,
  stock: 0,
  minStock: 10,
  supplier: '',
  location: ''
}

const form = ref({ ...defaultForm })

const rules = {
  name: [{ required: true, message: '请输入商品名称', trigger: 'blur' }],
  barcode: [{ required: true, message: '请输入条形码', trigger: 'blur' }],
  sku: [{ required: true, message: '请输入SKU编码', trigger: 'blur' }],
  category: [{ required: true, message: '请选择分类', trigger: 'change' }],
  price: [{ required: true, message: '请输入单价', trigger: 'blur' }],
  supplier: [{ required: true, message: '请选择供应商', trigger: 'change' }]
}

watch(() => props.product, (val) => {
  if (val) {
    form.value = { ...val }
  } else {
    form.value = { ...defaultForm }
  }
}, { immediate: true })

const handleSubmit = async () => {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  emit('submit', { ...form.value })
}
</script>

<style scoped>
.product-form {
  padding: 0 10px;
}

.form-actions {
  text-align: right;
  margin-bottom: 0;
  padding-top: 10px;
  border-top: 1px solid #ebeef5;
}
</style>
