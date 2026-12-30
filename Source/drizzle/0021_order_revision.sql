-- Additive upgrade for the existing local SQLite store. Applied once by init-db.mjs.
ALTER TABLE customer_orders ADD COLUMN revision INTEGER NOT NULL DEFAULT 0;
CREATE TRIGGER IF NOT EXISTS office_order_revision AFTER UPDATE OF status,tracking,payment_status ON customer_orders
WHEN NEW.status <> OLD.status OR NEW.tracking IS NOT OLD.tracking OR NEW.payment_status <> OLD.payment_status
BEGIN
 UPDATE customer_orders SET revision = OLD.revision+1 WHERE id = NEW.id;
END;
CREATE INDEX IF NOT EXISTS office_order_date ON customer_orders(created_at DESC,id DESC);
