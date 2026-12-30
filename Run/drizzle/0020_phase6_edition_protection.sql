CREATE TRIGGER phase6_restrict_order_items
BEFORE INSERT ON customer_order_items
WHEN EXISTS (
  SELECT 1
  FROM product_catalogue
  WHERE id = NEW.product_id
  AND (
    json_extract(product_json, '$.section') = 'museum'
    OR json_extract(product_json, '$.previewOnly') = 1
    OR json_extract(product_json, '$.purchasable') = 0
  )
)
BEGIN
  SELECT RAISE(ABORT, 'PRODUCT_NOT_FOR_SALE');
END;

CREATE TRIGGER phase6_museum_stock_insert
BEFORE INSERT ON inventory
WHEN NEW.stock > 0
AND EXISTS (
  SELECT 1
  FROM product_catalogue
  WHERE id = NEW.product_id
  AND json_extract(product_json, '$.section') = 'museum'
)
BEGIN
  SELECT RAISE(ABORT, 'MUSEUM_STOCK_NOT_ALLOWED');
END;

CREATE TRIGGER phase6_museum_stock_update
BEFORE UPDATE ON inventory
WHEN NEW.stock > 0
AND EXISTS (
  SELECT 1
  FROM product_catalogue
  WHERE id = NEW.product_id
  AND json_extract(product_json, '$.section') = 'museum'
)
BEGIN
  SELECT RAISE(ABORT, 'MUSEUM_STOCK_NOT_ALLOWED');
END;

CREATE TRIGGER phase6_edition_stock_insert
AFTER INSERT ON inventory
WHEN EXISTS (
  SELECT 1
  FROM product_catalogue
  WHERE id = NEW.product_id
  AND json_extract(product_json, '$.section') = 'catalogue'
)
BEGIN
  SELECT CASE WHEN (
    COALESCE((
      SELECT SUM(stock)
      FROM inventory
      WHERE product_id = NEW.product_id
    ), 0)
    +
    COALESCE((
      SELECT SUM(i.quantity)
      FROM customer_order_items i
      JOIN customer_orders o ON o.id = i.order_id
      WHERE i.product_id = NEW.product_id
      AND o.status <> 'Cancelled'
      AND o.inventory_reserved = 1
      AND NOT EXISTS (
        SELECT 1 FROM order_service_requests r
        WHERE r.order_id = o.id
        AND r.kind = 'return'
        AND r.status = 'completed'
        AND r.restocked = 1
      )
    ), 0)
  ) > 500
  THEN RAISE(ABORT, 'EDITION_LIMIT_EXCEEDED')
  END;
END;

CREATE TRIGGER phase6_edition_stock_update
AFTER UPDATE OF stock, product_id ON inventory
WHEN EXISTS (
  SELECT 1
  FROM product_catalogue
  WHERE id = NEW.product_id
  AND json_extract(product_json, '$.section') = 'catalogue'
)
BEGIN
  SELECT CASE WHEN (
    COALESCE((
      SELECT SUM(stock)
      FROM inventory
      WHERE product_id = NEW.product_id
    ), 0)
    +
    COALESCE((
      SELECT SUM(i.quantity)
      FROM customer_order_items i
      JOIN customer_orders o ON o.id = i.order_id
      WHERE i.product_id = NEW.product_id
      AND o.status <> 'Cancelled'
      AND o.inventory_reserved = 1
      AND NOT EXISTS (
        SELECT 1 FROM order_service_requests r
        WHERE r.order_id = o.id
        AND r.kind = 'return'
        AND r.status = 'completed'
        AND r.restocked = 1
      )
    ), 0)
  ) > 500
  THEN RAISE(ABORT, 'EDITION_LIMIT_EXCEEDED')
  END;
END;