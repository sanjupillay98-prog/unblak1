CREATE TABLE IF NOT EXISTS product_interest (
  product_id TEXT NOT NULL,
  email TEXT NOT NULL,
  preferred_size TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (product_id, email)
);
