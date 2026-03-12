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
