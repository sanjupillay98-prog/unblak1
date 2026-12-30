CREATE TABLE order_service_requests (
 order_id TEXT PRIMARY KEY REFERENCES customer_orders(id),
 kind TEXT NOT NULL CHECK(kind IN ('cancel','return')),
 reason TEXT NOT NULL CHECK(length(reason) BETWEEN 10 AND 500),
 status TEXT NOT NULL DEFAULT 'requested' CHECK(status IN ('requested','approved','rejected','completed')),
 note TEXT NOT NULL DEFAULT '' CHECK(length(note)<=500),
 restocked INTEGER NOT NULL DEFAULT 0 CHECK(restocked IN (0,1)),
 revision INTEGER NOT NULL DEFAULT 0,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER service_eligible BEFORE INSERT ON order_service_requests BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM customer_orders o JOIN customer_order_accounts a ON a.order_id=o.id WHERE o.id=NEW.order_id AND ((NEW.kind='cancel' AND o.status IN ('New','Packed') AND o.payment_status='Unpaid') OR (NEW.kind='return' AND o.status='Delivered'))) THEN RAISE(ABORT,'INELIGIBLE_REQUEST') END;
END;
CREATE TRIGGER service_transition BEFORE UPDATE ON order_service_requests BEGIN
 SELECT CASE WHEN NEW.order_id<>OLD.order_id OR NEW.kind<>OLD.kind OR NEW.reason<>OLD.reason OR NEW.revision<>OLD.revision+1 OR NOT ((OLD.status='requested' AND NEW.status='rejected') OR (OLD.status='requested' AND OLD.kind='cancel' AND NEW.status='completed') OR (OLD.status='requested' AND OLD.kind='return' AND NEW.status='approved') OR (OLD.status='approved' AND OLD.kind='return' AND NEW.status='completed')) THEN RAISE(ABORT,'INVALID_TRANSITION') END;
 SELECT CASE WHEN NEW.status='completed' AND NEW.kind='cancel' AND NOT EXISTS(SELECT 1 FROM customer_orders WHERE id=NEW.order_id AND status IN ('New','Packed','Cancelled') AND payment_status='Unpaid') THEN RAISE(ABORT,'CANNOT_CANCEL') END;
 SELECT CASE WHEN NEW.kind='return' AND NEW.status IN ('approved','completed') AND NOT EXISTS(SELECT 1 FROM customer_orders WHERE id=NEW.order_id AND status='Delivered') THEN RAISE(ABORT,'NOT_DELIVERED') END;
 SELECT CASE WHEN NEW.restocked=1 AND NOT (NEW.kind='return' AND NEW.status='completed' AND EXISTS(SELECT 1 FROM customer_orders WHERE id=NEW.order_id AND inventory_reserved=1) AND EXISTS(SELECT 1 FROM customer_order_items WHERE order_id=NEW.order_id) AND NOT EXISTS(SELECT 1 FROM customer_order_items i WHERE i.order_id=NEW.order_id AND NOT EXISTS(SELECT 1 FROM inventory v WHERE v.product_id=i.product_id AND v.size=i.size))) THEN RAISE(ABORT,'RESTOCK_NOT_AVAILABLE') END;
END;
CREATE TRIGGER service_complete AFTER UPDATE ON order_service_requests WHEN NEW.status='completed' BEGIN
 UPDATE customer_orders SET status='Cancelled' WHERE id=NEW.order_id AND NEW.kind='cancel' AND status IN ('New','Packed');
 UPDATE inventory SET stock=stock+(SELECT SUM(quantity) FROM customer_order_items WHERE order_id=NEW.order_id AND product_id=inventory.product_id AND size=inventory.size),updated_at=CURRENT_TIMESTAMP WHERE NEW.kind='return' AND NEW.restocked=1 AND EXISTS(SELECT 1 FROM customer_order_items WHERE order_id=NEW.order_id AND product_id=inventory.product_id AND size=inventory.size);
 UPDATE product_passports SET revoked_at=CURRENT_TIMESTAMP WHERE NEW.kind='return' AND revoked_at IS NULL AND item_id IN (SELECT id FROM customer_order_items WHERE order_id=NEW.order_id);
END;
CREATE TRIGGER service_no_new_passports BEFORE INSERT ON product_passports WHEN EXISTS(SELECT 1 FROM customer_order_items i JOIN order_service_requests r ON r.order_id=i.order_id WHERE i.id=NEW.item_id AND r.kind='return' AND r.status='completed') BEGIN SELECT RAISE(ABORT,'ORDER_RETURNED'); END;
CREATE TRIGGER service_audit_insert AFTER INSERT ON order_service_requests BEGIN INSERT INTO control_audit(area,subject,detail) VALUES('Orders',NEW.order_id,'Customer '||NEW.kind||' requested'); END;
CREATE TRIGGER service_audit_update AFTER UPDATE ON order_service_requests BEGIN INSERT INTO control_audit(area,subject,detail) VALUES('Orders',NEW.order_id,NEW.kind||': '||OLD.status||' → '||NEW.status||'; return restocked: '||NEW.restocked); END;
