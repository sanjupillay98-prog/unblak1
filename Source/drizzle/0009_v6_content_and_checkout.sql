CREATE TABLE IF NOT EXISTS site_content (id INTEGER PRIMARY KEY CHECK(id=1), draft TEXT NOT NULL, published TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 0, last_action TEXT NOT NULL DEFAULT 'draft' CHECK(last_action IN ('draft','publish')), updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS checkout_requests (request_id TEXT PRIMARY KEY, fingerprint TEXT NOT NULL, order_id TEXT NOT NULL UNIQUE REFERENCES customer_orders(id), total INTEGER NOT NULL CHECK(total>0), created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS content_audit (id INTEGER PRIMARY KEY AUTOINCREMENT, action TEXT NOT NULL CHECK(action IN ('draft','publish')), revision INTEGER NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TRIGGER IF NOT EXISTS v6_check_catalogue_before_order_item
BEFORE INSERT ON customer_order_items
WHEN EXISTS (SELECT 1 FROM checkout_requests WHERE order_id=NEW.order_id)
BEGIN
  SELECT CASE WHEN NOT EXISTS (
    SELECT 1 FROM product_catalogue p
    WHERE p.id=NEW.product_id AND p.active=1
      AND json_extract(p.product_json,'$.price')=NEW.unit_price
      AND EXISTS (SELECT 1 FROM json_each(p.product_json,'$.sizes') WHERE value=NEW.size)
  ) THEN RAISE(ABORT,'PRICE_OR_PRODUCT_CHANGED') END;
END;
CREATE TRIGGER IF NOT EXISTS v6_content_insert_audit AFTER INSERT ON site_content BEGIN
 INSERT INTO content_audit(action,revision) VALUES (NEW.last_action,NEW.revision);
END;
CREATE TRIGGER IF NOT EXISTS v6_content_update_audit AFTER UPDATE OF revision ON site_content BEGIN
 INSERT INTO content_audit(action,revision) VALUES (NEW.last_action,NEW.revision);
END;
