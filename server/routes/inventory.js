import express from 'express'

export function createInventoryRouter(handlers) {
  const router = express.Router()

  router.get('/products', handlers.getProducts)
  router.get('/products/:id', handlers.getProductById)
  router.get('/products/barcode/:code', handlers.getProductByBarcode)
  router.post('/products', handlers.createProduct)
  router.put('/products/:id', handlers.updateProduct)
  router.delete('/products/:id', handlers.deleteProduct)

  router.post('/warehouse/quick-inbound', handlers.quickInbound)
  router.post('/warehouse/quick-outbound', handlers.quickOutbound)

  router.get('/stock-records', handlers.getStockRecords)
  router.get('/statistics', handlers.getStatistics)
  router.get('/statistics/category', handlers.getCategoryStats)
  router.get('/statistics/trend', handlers.getTrendData)

  return router
}
