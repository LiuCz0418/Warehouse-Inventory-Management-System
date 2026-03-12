import mysql from 'mysql2/promise'
import bcrypt from 'bcryptjs'

const CATEGORY_OPTIONS = ['电子配件', '外设产品', '办公用品', '生活用品', '食品饮料', '其他']
const SUPPLIER_OPTIONS = ['供应商A', '供应商B', '供应商C', '供应商D']
const AREA_OPTIONS = ['A区', 'B区', 'C区', 'D区']

const ROUTE_PATHS = ['/dashboard', '/inventory', '/records', '/alert', '/scanner', '/settings']
const DEFAULT_ROLE_PERMISSIONS = {
  admin: ROUTE_PATHS,
  operator: ['/dashboard', '/inventory', '/records', '/alert', '/scanner']
}

const BASE_USERS = [
  { username: 'admin', realName: '系统管理员', role: 'admin', phone: '13800138000', status: 1 },
  { username: 'admin2', realName: '仓储主管', role: 'admin', phone: '13800138010', status: 1 },
  { username: 'zhangsan', realName: '张三', role: 'operator', phone: '13800138001', status: 1 },
  { username: 'lisi', realName: '李四', role: 'operator', phone: '13800138002', status: 0 },
  { username: 'wangwu', realName: '王五', role: 'operator', phone: '13800138003', status: 1 }
]

const BASE_PRODUCTS = [
  {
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

function getDbConfigFromEnv() {
  return {
    host: process.env.MYSQL_HOST || '127.0.0.1',
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '123456',
    database: process.env.MYSQL_DATABASE || 'warehouse',
    waitForConnections: true,
    connectionLimit: Number(process.env.MYSQL_CONNECTION_LIMIT || 10),
    queueLimit: 0,
    charset: 'utf8mb4',
    decimalNumbers: true
  }
}

function generateProduct(index) {
  const category = CATEGORY_OPTIONS[index % CATEGORY_OPTIONS.length]
  const supplier = SUPPLIER_OPTIONS[index % SUPPLIER_OPTIONS.length]
  const area = AREA_OPTIONS[index % AREA_OPTIONS.length]
  const shelf = String((index % 8) + 1).padStart(2, '0')
  const level = String((index % 4) + 1).padStart(2, '0')

  let stock = 20 + ((index * 37) % 480)
  const minStock = 10 + ((index * 13) % 80)
  if (stock <= minStock) {
    stock = minStock + ((index % 30) + 5)
  }

  const price = Number((9.9 + ((index * 23) % 800) / 10).toFixed(2))
  const codeNumber = 6901234500000 + index
  const barcode = String(codeNumber).padStart(13, '0')

  const shortCategory = category.replace('产品', '').replace('用品', '').replace('配件', '')

  return {
    barcode,
    name: `${shortCategory}商品-${String(index + 1).padStart(3, '0')}`,
    sku: `SKU-${String(index + 1).padStart(5, '0')}`,
    category,
    stock,
    minStock,
    price,
    supplier,
    location: `${area}-${shelf}货架-${level}层`
  }
}

function buildSeedProducts(minProducts) {
  const merged = [...BASE_PRODUCTS]
  const extraCount = Math.max(0, minProducts - BASE_PRODUCTS.length)

  for (let i = 0; i < extraCount; i += 1) {
    merged.push(generateProduct(i))
  }

  return merged
}

function toMysqlDate(date) {
  return date.toISOString().slice(0, 19).replace('T', ' ')
}

function buildSeedRecords(products, expectedCount) {
  const records = []
  const perProduct = Math.max(1, Math.ceil(expectedCount / Math.max(products.length, 1)))

  products.forEach((product, pIndex) => {
    let simulatedStock = Math.max(0, product.stock - ((pIndex * 17) % 50))

    for (let i = 0; i < perProduct; i += 1) {
      let type = (pIndex + i) % 3 === 0 ? 2 : 1
      const quantity = ((pIndex * 19 + i * 7) % 35) + 5

      if (type === 2 && simulatedStock === 0) {
        type = 1
      }

      const beforeStock = simulatedStock
      const afterStock = type === 1
        ? beforeStock + quantity
        : Math.max(0, beforeStock - quantity)

      simulatedStock = afterStock

      const dayOffset = (pIndex * 5 + i * 3) % 45
      const hourOffset = (pIndex + i) % 24
      const createdAt = new Date(Date.now() - dayOffset * 24 * 3600 * 1000 - hourOffset * 3600 * 1000)

      records.push({
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        type,
        quantity,
        beforeStock,
        afterStock,
        operator: i % 2 === 0 ? '管理员' : `操作员${(pIndex % 5) + 1}`,
        scanType: i % 4 === 0 ? 1 : 0,
        createdAt: toMysqlDate(createdAt)
      })
    }
  })

  return records.slice(0, expectedCount)
}

function normalizeRolePermissions(role, paths) {
  const allowed = Array.from(new Set((paths || []).filter((item) => ROUTE_PATHS.includes(item))))

  if (role === 'admin') {
    if (!allowed.includes('/dashboard')) allowed.unshift('/dashboard')
    if (!allowed.includes('/settings')) allowed.push('/settings')
  }

  if (role === 'operator') {
    if (!allowed.includes('/dashboard')) allowed.unshift('/dashboard')
  }

  return allowed
}

async function buildSeedUsers(minUsers) {
  const passwordHash = await bcrypt.hash('123456', 10)
  const users = BASE_USERS.map((item) => ({
    ...item,
    passwordHash,
    lastLogin: null
  }))

  const extraCount = Math.max(0, minUsers - users.length)

  for (let i = 0; i < extraCount; i += 1) {
    const seq = String(i + 1).padStart(3, '0')
    users.push({
      username: `operator${seq}`,
      passwordHash,
      realName: `测试员${seq}`,
      role: 'operator',
      phone: `1390000${String(i + 1).padStart(4, '0')}`,
      status: 1,
      lastLogin: null
    })
  }

  return users
}

export async function ensureSchema(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS products (
      id INT PRIMARY KEY AUTO_INCREMENT,
      barcode VARCHAR(32) NOT NULL UNIQUE,
      name VARCHAR(128) NOT NULL,
      sku VARCHAR(64) NOT NULL,
      category VARCHAR(64) NOT NULL,
      stock INT NOT NULL DEFAULT 0,
      min_stock INT NOT NULL DEFAULT 10,
      price DECIMAL(10, 2) NOT NULL DEFAULT 0,
      supplier VARCHAR(128) DEFAULT '',
      location VARCHAR(128) DEFAULT '',
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_products_category (category),
      INDEX idx_products_sku (sku)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `)

  await pool.query(`
    CREATE TABLE IF NOT EXISTS stock_records (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      product_id INT NOT NULL,
      product_name VARCHAR(128) NOT NULL,
      sku VARCHAR(64) NOT NULL,
      type TINYINT NOT NULL,
      quantity INT NOT NULL,
      before_stock INT NOT NULL,
      after_stock INT NOT NULL,
      operator VARCHAR(64) NOT NULL DEFAULT '管理员',
      scan_type TINYINT NOT NULL DEFAULT 0,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_records_created_at (created_at),
      INDEX idx_records_product_id (product_id),
      INDEX idx_records_type (type)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `)

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT PRIMARY KEY AUTO_INCREMENT,
      username VARCHAR(64) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      real_name VARCHAR(64) NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'operator',
      phone VARCHAR(20) DEFAULT '',
      status TINYINT NOT NULL DEFAULT 1,
      last_login DATETIME NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_users_role (role),
      INDEX idx_users_status (status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `)

  await pool.query(`
    CREATE TABLE IF NOT EXISTS role_permissions (
      role VARCHAR(20) PRIMARY KEY,
      route_paths JSON NOT NULL,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `)
}

async function upsertProducts(pool, products) {
  for (const product of products) {
    await pool.query(
      `
        INSERT INTO products (
          barcode, name, sku, category, stock, min_stock, price, supplier, location
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          name = VALUES(name),
          sku = VALUES(sku),
          category = VALUES(category),
          stock = VALUES(stock),
          min_stock = VALUES(min_stock),
          price = VALUES(price),
          supplier = VALUES(supplier),
          location = VALUES(location)
      `,
      [
        product.barcode,
        product.name,
        product.sku,
        product.category,
        product.stock,
        product.minStock,
        product.price,
        product.supplier,
        product.location
      ]
    )
  }
}

async function batchInsertRecords(pool, records) {
  if (records.length === 0) {
    return
  }

  const values = records.map((record) => [
    record.productId,
    record.productName,
    record.sku,
    record.type,
    record.quantity,
    record.beforeStock,
    record.afterStock,
    record.operator,
    record.scanType,
    record.createdAt
  ])

  await pool.query(
    `
      INSERT INTO stock_records (
        product_id, product_name, sku, type, quantity,
        before_stock, after_stock, operator, scan_type, created_at
      ) VALUES ?
    `,
    [values]
  )
}

async function upsertUsers(pool, users) {
  for (const user of users) {
    await pool.query(
      `
        INSERT INTO users (
          username, password_hash, real_name, role, phone, status, last_login
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          real_name = VALUES(real_name),
          role = VALUES(role),
          phone = VALUES(phone),
          status = VALUES(status)
      `,
      [
        user.username,
        user.passwordHash,
        user.realName,
        user.role,
        user.phone || '',
        Number(user.status) === 0 ? 0 : 1,
        user.lastLogin
      ]
    )
  }
}

async function ensureRolePermissions(pool) {
  const [rows] = await pool.query('SELECT role FROM role_permissions')
  const existing = new Set(rows.map((item) => item.role))

  for (const role of Object.keys(DEFAULT_ROLE_PERMISSIONS)) {
    if (!existing.has(role)) {
      await pool.query(
        'INSERT INTO role_permissions (role, route_paths) VALUES (?, ?) ON DUPLICATE KEY UPDATE role = role',
        [role, JSON.stringify(normalizeRolePermissions(role, DEFAULT_ROLE_PERMISSIONS[role]))]
      )
    }
  }
}

export async function seedIfNeeded(pool, options = {}) {
  const minProducts = Number(options.minProducts || 120)
  const minRecords = Number(options.minRecords || 600)
  const minUsers = Number(options.minUsers || 32)

  const [[productsCountRow]] = await pool.query('SELECT COUNT(*) AS count FROM products')
  const productsCount = Number(productsCountRow.count || 0)

  if (productsCount < minProducts) {
    const products = buildSeedProducts(minProducts)
    await upsertProducts(pool, products)
  }

  const [[recordsCountRow]] = await pool.query('SELECT COUNT(*) AS count FROM stock_records')
  const recordsCount = Number(recordsCountRow.count || 0)

  if (recordsCount < minRecords) {
    const [products] = await pool.query(
      'SELECT id, name, sku, stock FROM products ORDER BY id ASC'
    )

    const appendCount = minRecords - recordsCount
    const seedRecords = buildSeedRecords(products, minRecords).slice(0, appendCount)

    const chunkSize = 300
    for (let i = 0; i < seedRecords.length; i += chunkSize) {
      const chunk = seedRecords.slice(i, i + chunkSize)
      await batchInsertRecords(pool, chunk)
    }
  }

  const [[usersCountRow]] = await pool.query('SELECT COUNT(*) AS count FROM users')
  const usersCount = Number(usersCountRow.count || 0)

  if (usersCount < minUsers) {
    const users = await buildSeedUsers(minUsers)
    await upsertUsers(pool, users)
  } else {
    const baseUsers = await buildSeedUsers(BASE_USERS.length)
    await upsertUsers(pool, baseUsers.slice(0, BASE_USERS.length))
  }

  await ensureRolePermissions(pool)

  const [[finalProductsCountRow]] = await pool.query('SELECT COUNT(*) AS count FROM products')
  const [[finalRecordsCountRow]] = await pool.query('SELECT COUNT(*) AS count FROM stock_records')
  const [[finalUsersCountRow]] = await pool.query('SELECT COUNT(*) AS count FROM users')
  const [[finalRolesCountRow]] = await pool.query('SELECT COUNT(*) AS count FROM role_permissions')

  return {
    products: Number(finalProductsCountRow.count || 0),
    records: Number(finalRecordsCountRow.count || 0),
    users: Number(finalUsersCountRow.count || 0),
    roles: Number(finalRolesCountRow.count || 0)
  }
}

export async function setupDatabase(options = {}) {
  const pool = mysql.createPool(getDbConfigFromEnv())

  await pool.query('SELECT 1')
  await ensureSchema(pool)
  const seeded = await seedIfNeeded(pool, options)

  return { pool, seeded, config: getDbConfigFromEnv() }
}
