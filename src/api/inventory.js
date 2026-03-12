import request from '@/utils/request'

/**
 * 根据条形码查询商品信息
 */
export function getProductByBarcode(barcode) {
    return request({
        url: `/api/products/barcode/${barcode}`,
        method: 'get'
    })
}

/**
 * 快速入库
 */
export function quickInbound(data) {
    return request({
        url: '/api/warehouse/quick-inbound',
        method: 'post',
        data
    })
}

/**
 * 快速出库
 */
export function quickOutbound(data) {
    return request({
        url: '/api/warehouse/quick-outbound',
        method: 'post',
        data
    })
}

/**
 * 获取库存列表
 */
export function getInventoryList(params) {
    return request({
        url: '/api/products',
        method: 'get',
        params
    })
}

/**
 * 添加商品
 */
export function addProduct(data) {
    return request({
        url: '/api/products',
        method: 'post',
        data
    })
}

/**
 * 更新商品
 */
export function updateProduct(id, data) {
    return request({
        url: `/api/products/${id}`,
        method: 'put',
        data
    })
}

/**
 * 删除商品
 */
export function deleteProduct(id) {
    return request({
        url: `/api/products/${id}`,
        method: 'delete'
    })
}

/**
 * 获取流水记录
 */
export function getStockRecords(params) {
    return request({
        url: '/api/stock-records',
        method: 'get',
        params
    })
}

/**
 * 获取统计数据
 */
export function getStatistics() {
    return request({
        url: '/api/statistics',
        method: 'get'
    })
}

/**
 * 获取分类统计
 */
export function getCategoryStats() {
    return request({
        url: '/api/statistics/category',
        method: 'get'
    })
}

/**
 * 获取趋势数据
 */
export function getTrendData(params) {
    return request({
        url: '/api/statistics/trend',
        method: 'get',
        params
    })
}
