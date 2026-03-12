import mysql from 'mysql2/promise'
import { seedIfNeeded } from '../db/setup.js'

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

async function main() {
  const minProducts = Number(process.env.SEED_MIN_PRODUCTS || 180)
  const minRecords = Number(process.env.SEED_MIN_RECORDS || 1500)
  const minUsers = Number(process.env.SEED_MIN_USERS || 40)

  try {
    const pool = mysql.createPool(getDbConfigFromEnv())
    const seeded = await seedIfNeeded(pool, { minProducts, minRecords, minUsers })
    console.log(`✅ 数据填充完成: products=${seeded.products}, records=${seeded.records}, users=${seeded.users}`)
    await pool.end()
  } catch (error) {
    console.error('❌ 数据填充失败:', error.message)
    process.exitCode = 1
  }
}

main()
