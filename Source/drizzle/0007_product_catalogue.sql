CREATE TABLE product_catalogue (
  id TEXT PRIMARY KEY,
  product_json TEXT NOT NULL
    CHECK (json_valid(product_json)),
  active INTEGER NOT NULL DEFAULT 1
    CHECK (active IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0
    CHECK (sort_order >= 0),
  revision INTEGER NOT NULL DEFAULT 1
    CHECK (revision >= 1),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_product_catalogue_active
ON product_catalogue(active, sort_order);