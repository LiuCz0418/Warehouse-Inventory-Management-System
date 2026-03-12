export const ROLE_OPTIONS = [
  { label: '管理员', value: 'admin' },
  { label: '操作员', value: 'operator' }
]

export const ROUTE_CATALOG = [
  { path: '/dashboard', title: '工作台' },
  { path: '/inventory', title: '库存管理' },
  { path: '/records', title: '出入库记录' },
  { path: '/alert', title: '库存预警' },
  { path: '/scanner', title: '扫码录入' },
  { path: '/settings', title: '系统设置' }
]

export const DEFAULT_ROLE_PERMISSIONS = {
  admin: ROUTE_CATALOG.map((item) => item.path),
  operator: ['/dashboard', '/inventory', '/records', '/alert', '/scanner']
}
