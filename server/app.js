import express from 'express'
import cors from 'cors'
import bcrypt from 'bcryptjs'
import { setupDatabase } from './db/setup.js'

const app = express()
app.use(cors())
app.use(express.json())

// ========== 内存回退数据（数据库不可用时启用） ==========
let products = [
  {
    id: 1,
    barcode: '6901234567890',
    name: '无线鼠标 M220',
    sku: 'XM-220-BLK',
    category: '电子配件',
    stock: 150,
    minStock: 50,
    price: 89.0,
    supplier: '供应商A',
    location: 'A区-01货架-03层'
  },
  {
    id: 2,
    barcode: '6901234567891',
    name: '机械键盘 K8',
    sku: 'KC-K8-RGB',
    category: '电子配件',
    stock: 45,
    minStock: 30,
    price: 299.0,
    supplier: '供应商B',
    location: 'A区-02货架-01层'
  },
  {
    id: 3,
    barcode: '6901234567892',
    name: 'Type-C 数据线',
    sku: 'CB-TC-002',
    category: '外设产品',
    stock: 300,
    minStock: 100,
    price: 19.9,
    supplier: '供应商A',
    location: 'B区-05货架-02层'
  },
  {
    id: 4,
    barcode: '6901234567893',
    name: 'USB集线器 4口',
    sku: 'HB-U4-001',
    category: '外设产品',
    stock: 80,
    minStock: 20,
    price: 59.0,
    supplier: '供应商C',
    location: 'B区-03货架-01层'
  },
  {
    id: 5,
    barcode: '6901234567894',
    name: '显示器支架',
    sku: 'MS-DK-001',
    category: '办公用品',
    stock: 25,
    minStock: 10,
    price: 169.0,
    supplier: '供应商B',
    location: 'C区-01货架-02层'
  },
  {
    id: 6,
    barcode: '6901234567895',
    name: '鼠标垫 大号',
    sku: 'MP-L-BLK',
    category: '办公用品',
    stock: 200,
    minStock: 50,
    price: 29.9,
    supplier: '供应商A',
    location: 'C区-02货架-03层'
  }
]

let stockRecords = [
  {
    id: 1,
    productId: 1,
    productName: '无线鼠标 M220',
    sku: 'XM-220-BLK',
    type: 1,
    quantity: 50,
    beforeStock: 100,
    afterStock: 150,
    operator: '管理员',
    scanType: 0,
    createdAt: new Date(Date.now() - 3600000).toISOString()
  },
  {
    id: 2,
    productId: 2,
    productName: '机械键盘 K8',
    sku: 'KC-K8-RGB',
    type: 2,
    quantity: 5,
    beforeStock: 50,
    afterStock: 45,
    operator: '张三',
    scanType: 1,
    createdAt: new Date(Date.now() - 7200000).toISOString()
  }
]

let nextProductId = 7
let nextRecordId = 3
let dbPool = null

const ROUTE_PATHS = ['/dashboard', '/inventory', '/records', '/alert', '/scanner', '/settings']
const DEFAULT_ROLE_PERMISSIONS = {
  admin: ROUTE_PATHS,
  operator: ['/dashboard', '/inventory', '/records', '/alert', '/scanner']
}

const fallbackUsers = [
  { id: 1, username: 'admin', password: '123456', realName: '系统管理员', role: 'admin', phone: '13800138000', status: 1, lastLogin: null },
  { id: 2, username: 'zhangsan', password: '123456', realName: '张三', role: 'operator', phone: '13800138001', status: 1, lastLogin: null },
  { id: 3, username: 'lisi', password: '123456', realName: '李四', role: 'operator', phone: '13800138002', status: 0, lastLogin: null }
]

function pickProductPayload(payload = {}) {
  return {
    barcode: payload.barcode,
    name: payload.name,
    sku: payload.sku,
    category: payload.category,
    stock: Number(payload.stock || 0),
    minStock: Number(payload.minStock || 10),
    price: Number(payload.price || 0),
    supplier: payload.supplier || '',
    location: payload.location || ''
  }
}

function filterProductsWithQuery(list, query) {
  const name = query.name?.trim()
  const sku = query.sku?.trim()
  const category = query.category?.trim()
  const barcode = query.barcode?.trim()

  return list.filter((item) => {
    if (name && !item.name.includes(name)) return false
    if (sku && !item.sku.includes(sku)) return false
    if (category && item.category !== category) return false
    if (barcode && !item.barcode.includes(barcode)) return false
    return true
  })
}

function formatDateKey(date) {
  const d = new Date(date)
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${month}-${day}`
}

function toSafeInteger(value, fallback = 0) {
  const num = Number.parseInt(value, 10)
  if (Number.isNaN(num)) return fallback
  return num
}

function normalizeRole(role) {
  return role === 'admin' ? 'admin' : 'operator'
}

function normalizeRolePaths(role, paths) {
  const unique = Array.from(new Set((Array.isArray(paths) ? paths : []).filter((item) => ROUTE_PATHS.includes(item))))

  if (role === 'admin') {
    if (!unique.includes('/dashboard')) unique.unshift('/dashboard')
    if (!unique.includes('/settings')) unique.push('/settings')
  } else if (role === 'operator') {
    if (!unique.includes('/dashboard')) unique.unshift('/dashboard')
  }

  return unique
}

function formatDateTime(dateValue) {
  if (!dateValue) return ''
  const d = new Date(dateValue)
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  const hh = String(d.getHours()).padStart(2, '0')
  const mi = String(d.getMinutes()).padStart(2, '0')
  const ss = String(d.getSeconds()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd} ${hh}:${mi}:${ss}`
}

function sanitizeUserRow(row = {}) {
  return {
    id: Number(row.id),
    username: row.username,
    realName: row.realName || row.real_name || '',
    role: normalizeRole(row.role),
    phone: row.phone || '',
    status: Number(row.status) === 0 ? 0 : 1,
    lastLogin: row.lastLogin || row.last_login || ''
  }
}

async function fetchRolePermissionsMapFromDb() {
  if (!dbPool) {
    return {
      admin: [...DEFAULT_ROLE_PERMISSIONS.admin],
      operator: [...DEFAULT_ROLE_PERMISSIONS.operator]
    }
  }

  const [rows] = await dbPool.query('SELECT role, route_paths AS routePaths FROM role_permissions')
  const map = {
    admin: [...DEFAULT_ROLE_PERMISSIONS.admin],
    operator: [...DEFAULT_ROLE_PERMISSIONS.operator]
  }

  rows.forEach((row) => {
    const role = normalizeRole(row.role)
    let parsed = row.routePaths
    if (typeof parsed === 'string') {
      try {
        parsed = JSON.parse(parsed)
      } catch (error) {
        parsed = []
      }
    }
    map[role] = normalizeRolePaths(role, parsed)
  })

  return map
}

async function initDatabase() {
  try {
    const { pool, seeded, config } = await setupDatabase({
      minProducts: Number(process.env.SEED_MIN_PRODUCTS || 120),
      minRecords: Number(process.env.SEED_MIN_RECORDS || 600),
      minUsers: Number(process.env.SEED_MIN_USERS || 40)
    })

    dbPool = pool

    console.log(`✅ MySQL连接成功: ${config.host}:${config.port}/${config.database}`)
    console.log(`📦 数据库商品数: ${seeded.products}`)
    console.log(`📋 数据库流水数: ${seeded.records}`)
    console.log(`👥 数据库账号数: ${seeded.users}`)
    console.log(`🔐 角色权限配置: ${seeded.roles}`)
  } catch (error) {
    dbPool = null
    console.error('⚠️ MySQL不可用，已回退到内存模式:', error.message)
  }
}

function validateProductRequiredFields(payload) {
  if (!payload.barcode || !payload.name || !payload.sku || !payload.category) {
    return 'barcode、name、sku、category 为必填项'
  }

  return ''
}

// ========== API 路由 ==========

app.post('/api/auth/login', async (req, res) => {
  const username = String(req.body.username || '').trim()
  const password = String(req.body.password || '')

  if (!username || !password) {
    return res.status(400).json({ code: 400, message: '账号和密码不能为空' })
  }

  try {
    if (dbPool) {
      const [rows] = await dbPool.query(
        `
          SELECT
            id,
            username,
            password_hash AS passwordHash,
            real_name AS realName,
            role,
            phone,
            status,
            DATE_FORMAT(last_login, '%Y-%m-%d %H:%i:%s') AS lastLogin
          FROM users
          WHERE username = ?
          LIMIT 1
        `,
        [username]
      )

      if (rows.length === 0) {
        return res.status(400).json({ code: 400, message: '账号不存在' })
      }

      const user = rows[0]
      if (Number(user.status) === 0) {
        return res.status(403).json({ code: 403, message: '账号已禁用' })
      }

      const matched = await bcrypt.compare(password, String(user.passwordHash || ''))
      if (!matched) {
        return res.status(400).json({ code: 400, message: '密码错误' })
      }

      await dbPool.query('UPDATE users SET last_login = NOW() WHERE id = ?', [user.id])

      const rolePermissions = await fetchRolePermissionsMapFromDb()
      const responseUser = sanitizeUserRow({
        ...user,
        lastLogin: formatDateTime(new Date())
      })

      return res.json({
        code: 200,
        data: {
          user: responseUser,
          permissions: rolePermissions[responseUser.role] || []
        }
      })
    }

    const user = fallbackUsers.find((item) => item.username === username)
    if (!user) {
      return res.status(400).json({ code: 400, message: '账号不存在' })
    }
    if (Number(user.status) === 0) {
      return res.status(403).json({ code: 403, message: '账号已禁用' })
    }
    if (user.password !== password) {
      return res.status(400).json({ code: 400, message: '密码错误' })
    }

    user.lastLogin = formatDateTime(new Date())
    return res.json({
      code: 200,
      data: {
        user: sanitizeUserRow(user),
        permissions: DEFAULT_ROLE_PERMISSIONS[user.role] || []
      }
    })
  } catch (error) {
    console.error('登录失败:', error)
    return res.status(500).json({ code: 500, message: '登录失败' })
  }
})

app.get('/api/users', async (_req, res) => {
  try {
    if (dbPool) {
      const [rows] = await dbPool.query(
        `
          SELECT
            id,
            username,
            real_name AS realName,
            role,
            phone,
            status,
            DATE_FORMAT(last_login, '%Y-%m-%d %H:%i:%s') AS lastLogin
          FROM users
          ORDER BY id ASC
        `
      )

      return res.json({ code: 200, data: rows.map((item) => sanitizeUserRow(item)) })
    }

    return res.json({ code: 200, data: fallbackUsers.map((item) => sanitizeUserRow(item)) })
  } catch (error) {
    console.error('获取用户列表失败:', error)
    return res.status(500).json({ code: 500, message: '获取用户列表失败' })
  }
})

app.post('/api/users', async (req, res) => {
  const username = String(req.body.username || '').trim()
  const password = String(req.body.password || '')
  const realName = String(req.body.realName || '').trim()
  const role = normalizeRole(req.body.role)
  const phone = String(req.body.phone || '').trim()
  const status = Number(req.body.status) === 0 ? 0 : 1

  if (!username || !password || !realName) {
    return res.status(400).json({ code: 400, message: '用户名、密码、真实姓名不能为空' })
  }

  try {
    if (dbPool) {
      const passwordHash = await bcrypt.hash(password, 10)
      const [result] = await dbPool.query(
        `
          INSERT INTO users (
            username, password_hash, real_name, role, phone, status, last_login
          ) VALUES (?, ?, ?, ?, ?, ?, NULL)
        `,
        [username, passwordHash, realName, role, phone, status]
      )

      const [rows] = await dbPool.query(
        `
          SELECT
            id,
            username,
            real_name AS realName,
            role,
            phone,
            status,
            DATE_FORMAT(last_login, '%Y-%m-%d %H:%i:%s') AS lastLogin
          FROM users
          WHERE id = ?
          LIMIT 1
        `,
        [result.insertId]
      )

      return res.json({ code: 200, data: sanitizeUserRow(rows[0]), message: '用户创建成功' })
    }

    const nextId = fallbackUsers.length > 0 ? Math.max(...fallbackUsers.map((item) => item.id)) + 1 : 1
    const user = {
      id: nextId,
      username,
      password,
      realName,
      role,
      phone,
      status,
      lastLogin: ''
    }
    fallbackUsers.push(user)
    return res.json({ code: 200, data: sanitizeUserRow(user), message: '用户创建成功' })
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ code: 400, message: '用户名已存在' })
    }
    console.error('创建用户失败:', error)
    return res.status(500).json({ code: 500, message: '创建用户失败' })
  }
})

app.put('/api/users/:id', async (req, res) => {
  const id = toSafeInteger(req.params.id, -1)
  if (id <= 0) {
    return res.status(400).json({ code: 400, message: '用户ID不合法' })
  }

  try {
    if (dbPool) {
      const sets = []
      const values = []

      if (req.body.username !== undefined) {
        sets.push('username = ?')
        values.push(String(req.body.username || '').trim())
      }
      if (req.body.realName !== undefined) {
        sets.push('real_name = ?')
        values.push(String(req.body.realName || '').trim())
      }
      if (req.body.role !== undefined) {
        sets.push('role = ?')
        values.push(normalizeRole(req.body.role))
      }
      if (req.body.phone !== undefined) {
        sets.push('phone = ?')
        values.push(String(req.body.phone || '').trim())
      }
      if (req.body.status !== undefined) {
        sets.push('status = ?')
        values.push(Number(req.body.status) === 0 ? 0 : 1)
      }
      if (req.body.password) {
        sets.push('password_hash = ?')
        values.push(await bcrypt.hash(String(req.body.password), 10))
      }

      if (sets.length === 0) {
        return res.status(400).json({ code: 400, message: '没有可更新字段' })
      }

      values.push(id)
      const [result] = await dbPool.query(
        `UPDATE users SET ${sets.join(', ')}, updated_at = NOW() WHERE id = ?`,
        values
      )

      if (result.affectedRows === 0) {
        return res.status(404).json({ code: 404, message: '用户不存在' })
      }

      const [rows] = await dbPool.query(
        `
          SELECT
            id,
            username,
            real_name AS realName,
            role,
            phone,
            status,
            DATE_FORMAT(last_login, '%Y-%m-%d %H:%i:%s') AS lastLogin
          FROM users
          WHERE id = ?
          LIMIT 1
        `,
        [id]
      )

      return res.json({ code: 200, data: sanitizeUserRow(rows[0]), message: '用户更新成功' })
    }

    const index = fallbackUsers.findIndex((item) => item.id === id)
    if (index === -1) {
      return res.status(404).json({ code: 404, message: '用户不存在' })
    }

    fallbackUsers[index] = {
      ...fallbackUsers[index],
      ...req.body
    }
    return res.json({ code: 200, data: sanitizeUserRow(fallbackUsers[index]), message: '用户更新成功' })
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ code: 400, message: '用户名已存在' })
    }
    console.error('更新用户失败:', error)
    return res.status(500).json({ code: 500, message: '更新用户失败' })
  }
})

app.delete('/api/users/:id', async (req, res) => {
  const id = toSafeInteger(req.params.id, -1)
  if (id <= 0) {
    return res.status(400).json({ code: 400, message: '用户ID不合法' })
  }

  try {
    if (dbPool) {
      const [targetRows] = await dbPool.query('SELECT id, role FROM users WHERE id = ? LIMIT 1', [id])
      if (targetRows.length === 0) {
        return res.status(404).json({ code: 404, message: '用户不存在' })
      }

      const target = targetRows[0]
      if (target.role === 'admin') {
        const [[adminCount]] = await dbPool.query('SELECT COUNT(*) AS count FROM users WHERE role = ?', ['admin'])
        if (Number(adminCount.count) <= 1) {
          return res.status(400).json({ code: 400, message: '至少保留一个管理员账号' })
        }
      }

      await dbPool.query('DELETE FROM users WHERE id = ?', [id])
      return res.json({ code: 200, message: '用户删除成功' })
    }

    const index = fallbackUsers.findIndex((item) => item.id === id)
    if (index === -1) {
      return res.status(404).json({ code: 404, message: '用户不存在' })
    }
    fallbackUsers.splice(index, 1)
    return res.json({ code: 200, message: '用户删除成功' })
  } catch (error) {
    console.error('删除用户失败:', error)
    return res.status(500).json({ code: 500, message: '删除用户失败' })
  }
})

app.get('/api/role-permissions', async (_req, res) => {
  try {
    if (dbPool) {
      const map = await fetchRolePermissionsMapFromDb()
      return res.json({ code: 200, data: map })
    }

    return res.json({
      code: 200,
      data: {
        admin: [...DEFAULT_ROLE_PERMISSIONS.admin],
        operator: [...DEFAULT_ROLE_PERMISSIONS.operator]
      }
    })
  } catch (error) {
    console.error('获取角色权限失败:', error)
    return res.status(500).json({ code: 500, message: '获取角色权限失败' })
  }
})

app.put('/api/role-permissions/:role', async (req, res) => {
  const role = normalizeRole(req.params.role)
  const normalizedPaths = normalizeRolePaths(role, req.body.paths)

  try {
    if (dbPool) {
      await dbPool.query(
        `
          INSERT INTO role_permissions (role, route_paths)
          VALUES (?, ?)
          ON DUPLICATE KEY UPDATE route_paths = VALUES(route_paths), updated_at = NOW()
        `,
        [role, JSON.stringify(normalizedPaths)]
      )

      const map = await fetchRolePermissionsMapFromDb()
      return res.json({ code: 200, data: map, message: '角色权限已更新' })
    }

    DEFAULT_ROLE_PERMISSIONS[role] = normalizedPaths
    return res.json({ code: 200, data: DEFAULT_ROLE_PERMISSIONS, message: '角色权限已更新' })
  } catch (error) {
    console.error('更新角色权限失败:', error)
    return res.status(500).json({ code: 500, message: '更新角色权限失败' })
  }
})

app.get('/api/products', async (req, res) => {
  try {
    if (dbPool) {
      const name = req.query.name?.trim()
      const sku = req.query.sku?.trim()
      const category = req.query.category?.trim()
      const barcode = req.query.barcode?.trim()

      let sql = `
        SELECT
          id,
          barcode,
          name,
          sku,
          category,
          stock,
          min_stock AS minStock,
          price,
          supplier,
          location
        FROM products
        WHERE 1 = 1
      `
      const params = []

      if (name) {
        sql += ' AND name LIKE ?'
        params.push(`%${name}%`)
      }
      if (sku) {
        sql += ' AND sku LIKE ?'
        params.push(`%${sku}%`)
      }
      if (category) {
        sql += ' AND category = ?'
        params.push(category)
      }
      if (barcode) {
        sql += ' AND barcode LIKE ?'
        params.push(`%${barcode}%`)
      }

      sql += ' ORDER BY id DESC'

      const [rows] = await dbPool.query(sql, params)
      return res.json({ code: 200, data: rows })
    }

    const filtered = filterProductsWithQuery(products, req.query)
    return res.json({ code: 200, data: filtered })
  } catch (error) {
    console.error('获取商品列表失败:', error)
    return res.status(500).json({ code: 500, message: '获取商品列表失败' })
  }
})

app.get('/api/products/:id', async (req, res) => {
  const id = toSafeInteger(req.params.id, -1)
  if (id <= 0) {
    return res.status(400).json({ code: 400, message: '商品ID不合法' })
  }

  try {
    if (dbPool) {
      const [rows] = await dbPool.query(
        `
          SELECT
            id,
            barcode,
            name,
            sku,
            category,
            stock,
            min_stock AS minStock,
            price,
            supplier,
            location
          FROM products
          WHERE id = ?
          LIMIT 1
        `,
        [id]
      )

      if (rows.length === 0) {
        return res.status(404).json({ code: 404, message: '商品不存在' })
      }

      return res.json({ code: 200, data: rows[0] })
    }

    const product = products.find((item) => item.id === id)
    if (!product) {
      return res.status(404).json({ code: 404, message: '商品不存在' })
    }

    return res.json({ code: 200, data: product })
  } catch (error) {
    console.error('获取商品失败:', error)
    return res.status(500).json({ code: 500, message: '获取商品失败' })
  }
})

app.get('/api/products/barcode/:code', async (req, res) => {
  const code = String(req.params.code || '').trim()
  if (!code) {
    return res.status(400).json({ code: 400, message: '条形码不能为空' })
  }

  try {
    if (dbPool) {
      const [rows] = await dbPool.query(
        `
          SELECT
            id,
            barcode,
            name,
            sku,
            category,
            stock,
            min_stock AS minStock,
            price,
            supplier,
            location
          FROM products
          WHERE barcode = ?
          LIMIT 1
        `,
        [code]
      )

      if (rows.length === 0) {
        return res.status(404).json({ code: 404, data: null, message: '未找到商品' })
      }

      return res.json({ code: 200, data: rows[0] })
    }

    const product = products.find((item) => item.barcode === code)
    if (!product) {
      return res.status(404).json({ code: 404, data: null, message: '未找到商品' })
    }

    return res.json({ code: 200, data: product })
  } catch (error) {
    console.error('条码查询失败:', error)
    return res.status(500).json({ code: 500, message: '条码查询失败' })
  }
})

app.post('/api/products', async (req, res) => {
  const payload = pickProductPayload(req.body)
  const validationError = validateProductRequiredFields(payload)

  if (validationError) {
    return res.status(400).json({ code: 400, message: validationError })
  }

  try {
    if (dbPool) {
      const [result] = await dbPool.query(
        `
          INSERT INTO products (
            barcode,
            name,
            sku,
            category,
            stock,
            min_stock,
            price,
            supplier,
            location
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          payload.barcode,
          payload.name,
          payload.sku,
          payload.category,
          payload.stock,
          payload.minStock,
          payload.price,
          payload.supplier,
          payload.location
        ]
      )

      const [rows] = await dbPool.query(
        `
          SELECT
            id,
            barcode,
            name,
            sku,
            category,
            stock,
            min_stock AS minStock,
            price,
            supplier,
            location
          FROM products
          WHERE id = ?
        `,
        [result.insertId]
      )

      return res.json({ code: 200, data: rows[0], message: '添加成功' })
    }

    const newProduct = {
      id: nextProductId++,
      ...payload
    }
    products.push(newProduct)
    return res.json({ code: 200, data: newProduct, message: '添加成功' })
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ code: 400, message: '条形码已存在' })
    }

    console.error('添加商品失败:', error)
    return res.status(500).json({ code: 500, message: '添加商品失败' })
  }
})

app.put('/api/products/:id', async (req, res) => {
  const id = toSafeInteger(req.params.id, -1)
  if (id <= 0) {
    return res.status(400).json({ code: 400, message: '商品ID不合法' })
  }

  try {
    if (dbPool) {
      const dbFieldMap = {
        barcode: 'barcode',
        name: 'name',
        sku: 'sku',
        category: 'category',
        stock: 'stock',
        minStock: 'min_stock',
        price: 'price',
        supplier: 'supplier',
        location: 'location'
      }

      const sets = []
      const values = []

      for (const key of Object.keys(dbFieldMap)) {
        if (req.body[key] !== undefined) {
          sets.push(`${dbFieldMap[key]} = ?`)
          values.push(req.body[key])
        }
      }

      if (sets.length === 0) {
        return res.status(400).json({ code: 400, message: '没有可更新字段' })
      }

      values.push(id)

      const [result] = await dbPool.query(
        `UPDATE products SET ${sets.join(', ')}, updated_at = NOW() WHERE id = ?`,
        values
      )

      if (result.affectedRows === 0) {
        return res.status(404).json({ code: 404, message: '商品不存在' })
      }

      const [rows] = await dbPool.query(
        `
          SELECT
            id,
            barcode,
            name,
            sku,
            category,
            stock,
            min_stock AS minStock,
            price,
            supplier,
            location
          FROM products
          WHERE id = ?
        `,
        [id]
      )

      return res.json({ code: 200, data: rows[0], message: '更新成功' })
    }

    const index = products.findIndex((item) => item.id === id)
    if (index === -1) {
      return res.status(404).json({ code: 404, message: '商品不存在' })
    }

    products[index] = { ...products[index], ...req.body }
    return res.json({ code: 200, data: products[index], message: '更新成功' })
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ code: 400, message: '条形码已存在' })
    }

    console.error('更新商品失败:', error)
    return res.status(500).json({ code: 500, message: '更新商品失败' })
  }
})

app.delete('/api/products/:id', async (req, res) => {
  const id = toSafeInteger(req.params.id, -1)
  if (id <= 0) {
    return res.status(400).json({ code: 400, message: '商品ID不合法' })
  }

  try {
    if (dbPool) {
      const [result] = await dbPool.query('DELETE FROM products WHERE id = ?', [id])
      if (result.affectedRows === 0) {
        return res.status(404).json({ code: 404, message: '商品不存在' })
      }

      return res.json({ code: 200, message: '删除成功' })
    }

    const index = products.findIndex((item) => item.id === id)
    if (index === -1) {
      return res.status(404).json({ code: 404, message: '商品不存在' })
    }

    products.splice(index, 1)
    return res.json({ code: 200, message: '删除成功' })
  } catch (error) {
    console.error('删除商品失败:', error)
    return res.status(500).json({ code: 500, message: '删除商品失败' })
  }
})

app.post('/api/warehouse/quick-inbound', async (req, res) => {
  const productId = toSafeInteger(req.body.productId, -1)
  const quantity = toSafeInteger(req.body.quantity, 0)
  const operator = req.body.operator || '管理员'
  const scanType = toSafeInteger(req.body.scanType, 0)

  if (productId <= 0 || quantity <= 0) {
    return res.status(400).json({ code: 400, message: 'productId 和 quantity 必须为正整数' })
  }

  try {
    if (dbPool) {
      const conn = await dbPool.getConnection()
      try {
        await conn.beginTransaction()

        const [productRows] = await conn.query(
          `
            SELECT
              id,
              barcode,
              name,
              sku,
              category,
              stock,
              min_stock AS minStock,
              price,
              supplier,
              location
            FROM products
            WHERE id = ?
            FOR UPDATE
          `,
          [productId]
        )

        if (productRows.length === 0) {
          await conn.rollback()
          return res.status(404).json({ code: 404, message: '商品不存在' })
        }

        const product = productRows[0]
        const beforeStock = Number(product.stock)
        const afterStock = beforeStock + quantity

        await conn.query('UPDATE products SET stock = ? WHERE id = ?', [afterStock, productId])

        await conn.query(
          `
            INSERT INTO stock_records (
              product_id,
              product_name,
              sku,
              type,
              quantity,
              before_stock,
              after_stock,
              operator,
              scan_type,
              created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
          `,
          [
            productId,
            product.name,
            product.sku,
            1,
            quantity,
            beforeStock,
            afterStock,
            operator,
            scanType
          ]
        )

        await conn.commit()

        return res.json({
          code: 200,
          message: '入库成功',
          data: {
            ...product,
            stock: afterStock
          }
        })
      } catch (error) {
        await conn.rollback()
        throw error
      } finally {
        conn.release()
      }
    }

    const product = products.find((item) => item.id === productId)
    if (!product) {
      return res.status(404).json({ code: 404, message: '商品不存在' })
    }

    const beforeStock = product.stock
    product.stock += quantity

    stockRecords.unshift({
      id: nextRecordId++,
      productId,
      productName: product.name,
      sku: product.sku,
      type: 1,
      quantity,
      beforeStock,
      afterStock: product.stock,
      operator,
      scanType,
      createdAt: new Date().toISOString()
    })

    return res.json({ code: 200, message: '入库成功', data: product })
  } catch (error) {
    console.error('快速入库失败:', error)
    return res.status(500).json({ code: 500, message: '快速入库失败' })
  }
})

app.post('/api/warehouse/quick-outbound', async (req, res) => {
  const productId = toSafeInteger(req.body.productId, -1)
  const quantity = toSafeInteger(req.body.quantity, 0)
  const operator = req.body.operator || '管理员'
  const scanType = toSafeInteger(req.body.scanType, 0)

  if (productId <= 0 || quantity <= 0) {
    return res.status(400).json({ code: 400, message: 'productId 和 quantity 必须为正整数' })
  }

  try {
    if (dbPool) {
      const conn = await dbPool.getConnection()
      try {
        await conn.beginTransaction()

        const [productRows] = await conn.query(
          `
            SELECT
              id,
              barcode,
              name,
              sku,
              category,
              stock,
              min_stock AS minStock,
              price,
              supplier,
              location
            FROM products
            WHERE id = ?
            FOR UPDATE
          `,
          [productId]
        )

        if (productRows.length === 0) {
          await conn.rollback()
          return res.status(404).json({ code: 404, message: '商品不存在' })
        }

        const product = productRows[0]
        const beforeStock = Number(product.stock)

        if (beforeStock < quantity) {
          await conn.rollback()
          return res.status(400).json({ code: 400, message: '库存不足' })
        }

        const afterStock = beforeStock - quantity

        await conn.query('UPDATE products SET stock = ? WHERE id = ?', [afterStock, productId])

        await conn.query(
          `
            INSERT INTO stock_records (
              product_id,
              product_name,
              sku,
              type,
              quantity,
              before_stock,
              after_stock,
              operator,
              scan_type,
              created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
          `,
          [
            productId,
            product.name,
            product.sku,
            2,
            quantity,
            beforeStock,
            afterStock,
            operator,
            scanType
          ]
        )

        await conn.commit()

        return res.json({
          code: 200,
          message: '出库成功',
          data: {
            ...product,
            stock: afterStock
          }
        })
      } catch (error) {
        await conn.rollback()
        throw error
      } finally {
        conn.release()
      }
    }

    const product = products.find((item) => item.id === productId)
    if (!product) {
      return res.status(404).json({ code: 404, message: '商品不存在' })
    }

    if (product.stock < quantity) {
      return res.status(400).json({ code: 400, message: '库存不足' })
    }

    const beforeStock = product.stock
    product.stock -= quantity

    stockRecords.unshift({
      id: nextRecordId++,
      productId,
      productName: product.name,
      sku: product.sku,
      type: 2,
      quantity,
      beforeStock,
      afterStock: product.stock,
      operator,
      scanType,
      createdAt: new Date().toISOString()
    })

    return res.json({ code: 200, message: '出库成功', data: product })
  } catch (error) {
    console.error('快速出库失败:', error)
    return res.status(500).json({ code: 500, message: '快速出库失败' })
  }
})

app.get('/api/stock-records', async (req, res) => {
  try {
    if (dbPool) {
      const type = toSafeInteger(req.query.type, 0)
      const productName = req.query.productName?.trim()
      const operator = req.query.operator?.trim()
      const startDate = req.query.startDate?.trim()
      const endDate = req.query.endDate?.trim()
      const limit = Math.min(Math.max(toSafeInteger(req.query.limit, 200), 1), 1000)

      let sql = `
        SELECT
          id,
          product_id AS productId,
          product_name AS productName,
          sku,
          type,
          quantity,
          before_stock AS beforeStock,
          after_stock AS afterStock,
          operator,
          scan_type AS scanType,
          DATE_FORMAT(created_at, '%Y-%m-%d %H:%i:%s') AS createdAt
        FROM stock_records
        WHERE 1 = 1
      `
      const params = []

      if (type === 1 || type === 2) {
        sql += ' AND type = ?'
        params.push(type)
      }
      if (productName) {
        sql += ' AND product_name LIKE ?'
        params.push(`%${productName}%`)
      }
      if (operator) {
        sql += ' AND operator LIKE ?'
        params.push(`%${operator}%`)
      }
      if (startDate) {
        sql += ' AND created_at >= ?'
        params.push(`${startDate} 00:00:00`)
      }
      if (endDate) {
        sql += ' AND created_at <= ?'
        params.push(`${endDate} 23:59:59`)
      }

      sql += ' ORDER BY created_at DESC LIMIT ?'
      params.push(limit)

      const [rows] = await dbPool.query(sql, params)
      return res.json({ code: 200, data: rows })
    }

    return res.json({ code: 200, data: stockRecords.slice(0, 200) })
  } catch (error) {
    console.error('获取流水失败:', error)
    return res.status(500).json({ code: 500, message: '获取流水失败' })
  }
})

app.get('/api/statistics', async (req, res) => {
  try {
    if (dbPool) {
      const [[summary]] = await dbPool.query(`
        SELECT
          COALESCE(SUM(stock), 0) AS totalStock,
          COALESCE(SUM(stock * price), 0) AS totalValue,
          COALESCE(SUM(CASE WHEN stock <= min_stock THEN 1 ELSE 0 END), 0) AS alertProducts
        FROM products
      `)

      const [[today]] = await dbPool.query(`
        SELECT
          COALESCE(SUM(CASE WHEN type = 1 AND DATE(created_at) = CURDATE() THEN 1 ELSE 0 END), 0) AS todayInbound,
          COALESCE(SUM(CASE WHEN type = 2 AND DATE(created_at) = CURDATE() THEN 1 ELSE 0 END), 0) AS todayOutbound
        FROM stock_records
      `)

      return res.json({
        code: 200,
        data: {
          totalStock: Number(summary.totalStock || 0),
          totalValue: Number(Number(summary.totalValue || 0).toFixed(2)),
          alertProducts: Number(summary.alertProducts || 0),
          todayInbound: Number(today.todayInbound || 0),
          todayOutbound: Number(today.todayOutbound || 0)
        }
      })
    }

    const totalStock = products.reduce((sum, item) => sum + item.stock, 0)
    const totalValue = products.reduce((sum, item) => sum + item.stock * item.price, 0)
    const alertProducts = products.filter((item) => item.stock <= item.minStock).length
    const todayStart = new Date()
    todayStart.setHours(0, 0, 0, 0)

    return res.json({
      code: 200,
      data: {
        totalStock,
        totalValue: Math.round(totalValue * 100) / 100,
        alertProducts,
        todayInbound: stockRecords.filter((item) => item.type === 1 && new Date(item.createdAt) >= todayStart).length,
        todayOutbound: stockRecords.filter((item) => item.type === 2 && new Date(item.createdAt) >= todayStart).length
      }
    })
  } catch (error) {
    console.error('获取统计数据失败:', error)
    return res.status(500).json({ code: 500, message: '获取统计数据失败' })
  }
})

app.get('/api/statistics/category', async (req, res) => {
  try {
    if (dbPool) {
      const [rows] = await dbPool.query(`
        SELECT category AS name, SUM(stock) AS value
        FROM products
        GROUP BY category
        ORDER BY value DESC
      `)

      return res.json({
        code: 200,
        data: rows.map((item) => ({
          name: item.name,
          value: Number(item.value || 0)
        }))
      })
    }

    const categoryMap = {}
    for (const product of products) {
      if (!categoryMap[product.category]) {
        categoryMap[product.category] = 0
      }
      categoryMap[product.category] += product.stock
    }

    const data = Object.entries(categoryMap).map(([name, value]) => ({ name, value }))
    return res.json({ code: 200, data })
  } catch (error) {
    console.error('获取分类统计失败:', error)
    return res.status(500).json({ code: 500, message: '获取分类统计失败' })
  }
})

app.get('/api/statistics/trend', async (req, res) => {
  const days = Math.min(Math.max(toSafeInteger(req.query.days, 30), 1), 90)

  try {
    if (dbPool) {
      const [rows] = await dbPool.query(
        `
          SELECT
            DATE(created_at) AS day,
            SUM(CASE WHEN type = 1 THEN quantity ELSE 0 END) AS inbound,
            SUM(CASE WHEN type = 2 THEN quantity ELSE 0 END) AS outbound
          FROM stock_records
          WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
          GROUP BY DATE(created_at)
        `,
        [days - 1]
      )

      const trendMap = new Map()
      for (const row of rows) {
        trendMap.set(formatDateKey(row.day), {
          inbound: Number(row.inbound || 0),
          outbound: Number(row.outbound || 0)
        })
      }

      const dates = []
      const inbound = []
      const outbound = []

      for (let i = days - 1; i >= 0; i -= 1) {
        const current = new Date()
        current.setDate(current.getDate() - i)

        const key = formatDateKey(current)
        const bucket = trendMap.get(key) || { inbound: 0, outbound: 0 }

        dates.push(key.slice(5))
        inbound.push(bucket.inbound)
        outbound.push(bucket.outbound)
      }

      return res.json({ code: 200, data: { dates, inbound, outbound } })
    }

    const dates = []
    const inbound = []
    const outbound = []

    for (let i = days - 1; i >= 0; i -= 1) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      dates.push(d.toISOString().split('T')[0].slice(5))
      inbound.push(Math.floor(Math.random() * 50) + 10)
      outbound.push(Math.floor(Math.random() * 40) + 5)
    }

    return res.json({ code: 200, data: { dates, inbound, outbound } })
  } catch (error) {
    console.error('获取趋势数据失败:', error)
    return res.status(500).json({ code: 500, message: '获取趋势数据失败' })
  }
})

const PORT = Number(process.env.PORT || 3000)

async function start() {
  await initDatabase()

  app.listen(PORT, () => {
    console.log(`✅ 服务运行在 http://localhost:${PORT}`)
    if (dbPool) {
      console.log('🗄️ 数据源: MySQL')
    } else {
      console.log('🧪 数据源: 内存回退模式')
      console.log(`📦 内存商品数: ${products.length}`)
      console.log(`📋 内存流水数: ${stockRecords.length}`)
    }
  })
}

start()
