CREATE DATABASE IF NOT EXISTS products_db;
USE products_db;

-- Categories table
CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(100) UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Products table
CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) UNIQUE NOT NULL,
  description TEXT,
  price DECIMAL(10, 2) NOT NULL,
  stock INT DEFAULT 0,
  category_id INT,
  image_url VARCHAR(500),
  sku VARCHAR(100) UNIQUE,
  status ENUM('active', 'inactive', 'discontinued') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
  INDEX idx_category (category_id),
  INDEX idx_status (status),
  INDEX idx_price (price)
);

-- Seed categories
INSERT INTO categories (name, slug, description) VALUES
  ('Electronics', 'electronics', 'Electronic devices and accessories'),
  ('Clothing', 'clothing', 'Apparel and fashion items'),
  ('Books', 'books', 'Books and publications'),
  ('Home & Garden', 'home-garden', 'Home improvement and garden products'),
  ('Sports', 'sports', 'Sports and outdoor equipment')
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- Seed products
INSERT INTO products (name, slug, description, price, stock, category_id, image_url, sku, status) VALUES
  ('MacBook Pro 16"', 'macbook-pro-16', 'Apple MacBook Pro with M3 chip, 16-inch Liquid Retina XDR display', 2499.99, 15, 1, 'https://picsum.photos/seed/macbook/400/300', 'AAPL-MBP16-M3', 'active'),
  ('Sony WH-1000XM5', 'sony-wh-1000xm5', 'Industry-leading noise canceling wireless headphones', 349.99, 42, 1, 'https://picsum.photos/seed/headphones/400/300', 'SNY-WH1000XM5', 'active'),
  ('iPhone 15 Pro', 'iphone-15-pro', 'Apple iPhone 15 Pro with titanium design and A17 Pro chip', 1199.99, 30, 1, 'https://picsum.photos/seed/iphone/400/300', 'AAPL-IP15PRO', 'active'),
  ('Nike Air Max 270', 'nike-air-max-270', 'Nike Air Max 270 running shoes with breathable mesh upper', 149.99, 85, 2, 'https://picsum.photos/seed/shoes/400/300', 'NK-AM270-BLK', 'active'),
  ('Levi''s 501 Jeans', 'levis-501-jeans', 'Classic straight fit jeans in original shrink-to-fit denim', 79.99, 120, 2, 'https://picsum.photos/seed/jeans/400/300', 'LV-501-BLU32', 'active'),
  ('Clean Code Book', 'clean-code', 'A Handbook of Agile Software Craftsmanship by Robert C. Martin', 34.99, 200, 3, 'https://picsum.photos/seed/book1/400/300', 'BK-CLNCODE', 'active'),
  ('The Pragmatic Programmer', 'pragmatic-programmer', 'Your Journey To Mastery, 20th Anniversary Edition', 39.99, 150, 3, 'https://picsum.photos/seed/book2/400/300', 'BK-PRAGPROG', 'active'),
  ('Dyson V15 Vacuum', 'dyson-v15', 'Cordless vacuum with laser dust detection and HEPA filtration', 749.99, 25, 4, 'https://picsum.photos/seed/vacuum/400/300', 'DYS-V15-DTT', 'active'),
  ('Weber Spirit Grill', 'weber-spirit-grill', 'Weber Spirit II E-310 3-burner liquid propane grill', 599.99, 18, 4, 'https://picsum.photos/seed/grill/400/300', 'WBR-SPRT-E310', 'active'),
  ('Trek FX 3 Bike', 'trek-fx3-bike', 'Trek FX 3 Disc fitness hybrid bike for commuting and recreation', 899.99, 10, 5, 'https://picsum.photos/seed/bike/400/300', 'TRK-FX3-SLV', 'active'),
  ('Yoga Mat Pro', 'yoga-mat-pro', 'Non-slip premium yoga mat with alignment lines, 6mm thick', 59.99, 75, 5, 'https://picsum.photos/seed/yoga/400/300', 'YGA-MAT-PRO', 'active'),
  ('Samsung 4K TV 65"', 'samsung-4k-tv-65', 'Samsung QLED 4K Smart TV 65 inch with Neo Quantum Processor', 1299.99, 12, 1, 'https://picsum.photos/seed/tv/400/300', 'SMS-QN65Q80C', 'active')
ON DUPLICATE KEY UPDATE stock = VALUES(stock);
