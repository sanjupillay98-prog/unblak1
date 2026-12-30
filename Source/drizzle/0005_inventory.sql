CREATE TABLE inventory (
  product_id TEXT NOT NULL,
  size TEXT NOT NULL,
  stock INTEGER NOT NULL DEFAULT 0
    CHECK (stock >= 0),
  low_stock_threshold INTEGER NOT NULL DEFAULT 5
    CHECK (low_stock_threshold >= 0),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (product_id, size)
);

ALTER TABLE customer_orders
ADD COLUMN inventory_reserved INTEGER NOT NULL DEFAULT 0
CHECK (inventory_reserved IN (0, 1));