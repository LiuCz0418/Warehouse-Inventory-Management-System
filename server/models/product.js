export async function findProductById(pool, id) {
  const [rows] = await pool.query(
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

  return rows[0] || null
}

export async function findProductByBarcode(pool, barcode) {
  const [rows] = await pool.query(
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
    [barcode]
  )

  return rows[0] || null
}
