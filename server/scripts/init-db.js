import { setupDatabase } from '../db/setup.js'

async function main() {
  try {
    const { pool, seeded, config } = await setupDatabase()
    console.log(`✅ MySQL连接成功: ${config.host}:${config.port}/${config.database}`)
    console.log(`📦 products: ${seeded.products}`)
    console.log(`📋 stock_records: ${seeded.records}`)
    console.log(`👥 users: ${seeded.users}`)
    console.log(`🔐 role_permissions: ${seeded.roles}`)
    await pool.end()
  } catch (error) {
    console.error('❌ 数据库初始化失败:', error.message)
    process.exitCode = 1
  }
}

main()
