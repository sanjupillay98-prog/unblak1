CREATE TABLE product_images (
  id TEXT PRIMARY KEY,
  filename TEXT NOT NULL,

  content_type TEXT NOT NULL CHECK (
    content_type IN (
      'image/jpeg',
      'image/png',
      'image/webp'
    )
  ),

  image_data BLOB NOT NULL,

  size_bytes INTEGER NOT NULL CHECK (
    size_bytes > 0 AND
    size_bytes <= 1048576
  ),

  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CHECK (length(image_data) = size_bytes)
);

CREATE INDEX idx_product_images_created
ON product_images(created_at);