import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import {
    getInventoryList,
    getStatistics,
    getStockRecords,
    addProduct,
    updateProduct,
    deleteProduct
} from '@/api/inventory'

export const useInventoryStore = defineStore('inventory', () => {
    // 状态
    const products = ref([])
    const statistics = ref({
        totalStock: 0,
        totalValue: 0,
        alertProducts: 0,
        todayInbound: 0,
        todayOutbound: 0
    })
    const records = ref([])
    const loading = ref(false)

    // 计算属性
    const alertProducts = computed(() => {
        return products.value.filter(p => p.stock <= p.minStock)
    })

    const totalProducts = computed(() => products.value.length)

    // 获取库存列表
    const fetchProducts = async (params = {}) => {
        loading.value = true
        try {
            const res = await getInventoryList(params)
            products.value = res.data || res
            return products.value
        } catch (error) {
            console.error('获取库存列表失败:', error)
            throw error
        } finally {
            loading.value = false
        }
    }

    // 获取统计数据
    const fetchStatistics = async () => {
        try {
            const res = await getStatistics()
            statistics.value = res.data || res
            return statistics.value
        } catch (error) {
            console.error('获取统计数据失败:', error)
            throw error
        }
    }

    // 获取流水记录
    const fetchRecords = async (params = {}) => {
        try {
            const res = await getStockRecords(params)
            records.value = res.data || res
            return records.value
        } catch (error) {
            console.error('获取流水记录失败:', error)
            throw error
        }
    }

    // 添加商品
    const createProduct = async (data) => {
        try {
            const res = await addProduct(data)
            await fetchProducts()
            return res
        } catch (error) {
            console.error('添加商品失败:', error)
            throw error
        }
    }

    // 更新商品
    const editProduct = async (id, data) => {
        try {
            const res = await updateProduct(id, data)
            await fetchProducts()
            return res
        } catch (error) {
            console.error('更新商品失败:', error)
            throw error
        }
    }

    // 删除商品
    const removeProduct = async (id) => {
        try {
            const res = await deleteProduct(id)
            await fetchProducts()
            return res
        } catch (error) {
            console.error('删除商品失败:', error)
            throw error
        }
    }

    return {
        products,
        statistics,
        records,
        loading,
        alertProducts,
        totalProducts,
        fetchProducts,
        fetchStatistics,
        fetchRecords,
        createProduct,
        editProduct,
        removeProduct
    }
})
