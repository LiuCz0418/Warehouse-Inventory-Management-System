// 商品分类
export const CATEGORIES = [
    { label: '电子配件', value: '电子配件' },
    { label: '外设产品', value: '外设产品' },
    { label: '办公用品', value: '办公用品' },
    { label: '生活用品', value: '生活用品' },
    { label: '食品饮料', value: '食品饮料' },
    { label: '其他', value: '其他' }
]

// 出入库类型
export const STOCK_TYPE = {
    INBOUND: 1,
    OUTBOUND: 2
}

export const STOCK_TYPE_MAP = {
    1: { label: '入库', type: 'success', icon: 'Upload' },
    2: { label: '出库', type: 'danger', icon: 'Download' }
}

// 扫码类型
export const SCAN_TYPE = {
    MANUAL: 0,
    SCANNER: 1
}

export const SCAN_TYPE_MAP = {
    0: '手动录入',
    1: '扫码录入'
}

// 仓库区域
export const WAREHOUSE_AREAS = ['A区', 'B区', 'C区', 'D区']

// 供应商列表
export const SUPPLIERS = [
    '供应商A',
    '供应商B',
    '供应商C',
    '供应商D'
]
