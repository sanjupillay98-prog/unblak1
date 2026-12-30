CREATE TABLE product_passports (
 serial TEXT PRIMARY KEY,
 item_id INTEGER NOT NULL REFERENCES customer_order_items(id),
 unit_no INTEGER NOT NULL CHECK(unit_no BETWEEN 1 AND 9),
 materials TEXT NOT NULL CHECK(length(materials) BETWEEN 1 AND 500),
 care TEXT NOT NULL CHECK(length(care) BETWEEN 1 AND 500),
 collection TEXT NOT NULL CHECK(length(collection) BETWEEN 1 AND 120),
 issued_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 revoked_at TEXT,
 UNIQUE(item_id,unit_no)
);
CREATE INDEX product_passports_item ON product_passports(item_id);
CREATE TRIGGER passport_eligible BEFORE INSERT ON product_passports BEGIN
 SELECT CASE WHEN NOT EXISTS (SELECT 1 FROM customer_order_items i JOIN customer_orders o ON o.id=i.order_id JOIN customer_order_accounts a ON a.order_id=o.id WHERE i.id=NEW.item_id AND NEW.unit_no<=i.quantity AND o.payment_status='Paid' AND o.status='Delivered') THEN RAISE(ABORT,'INELIGIBLE_PASSPORT') END;
END;
