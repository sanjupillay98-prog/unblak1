CREATE TABLE IF NOT EXISTS control_audit (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 area TEXT NOT NULL CHECK(area IN ('Inventory','Orders','Catalogue')),
 subject TEXT NOT NULL,
 detail TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_control_audit_time ON control_audit(created_at,id);
CREATE TRIGGER IF NOT EXISTS control_stock_insert AFTER INSERT ON inventory BEGIN
 INSERT INTO control_audit(area,subject,detail) VALUES('Inventory',NEW.product_id || ' / ' || NEW.size,'Stock initialized: ' || NEW.stock || '; threshold: ' || NEW.low_stock_threshold);
END;
CREATE TRIGGER IF NOT EXISTS control_stock_update AFTER UPDATE OF stock,low_stock_threshold ON inventory
WHEN OLD.stock <> NEW.stock OR OLD.low_stock_threshold <> NEW.low_stock_threshold BEGIN
 INSERT INTO control_audit(area,subject,detail) VALUES('Inventory',NEW.product_id || ' / ' || NEW.size,'Stock ' || OLD.stock || ' → ' || NEW.stock || '; threshold ' || OLD.low_stock_threshold || ' → ' || NEW.low_stock_threshold);
END;
CREATE TRIGGER IF NOT EXISTS control_order_insert AFTER INSERT ON customer_orders BEGIN
 INSERT INTO control_audit(area,subject,detail) VALUES('Orders',NEW.id,'Order created: ' || NEW.status || ' / ' || NEW.payment_status);
END;
CREATE TRIGGER IF NOT EXISTS control_order_update AFTER UPDATE OF status,payment_status ON customer_orders
WHEN OLD.status <> NEW.status OR OLD.payment_status <> NEW.payment_status BEGIN
 INSERT INTO control_audit(area,subject,detail) VALUES('Orders',NEW.id,OLD.status || ' → ' || NEW.status || '; payment ' || OLD.payment_status || ' → ' || NEW.payment_status);
END;
CREATE TRIGGER IF NOT EXISTS control_product_insert AFTER INSERT ON product_catalogue BEGIN
 INSERT INTO control_audit(area,subject,detail) VALUES('Catalogue',NEW.id,'Product created; active: ' || NEW.active);
END;
CREATE TRIGGER IF NOT EXISTS control_product_update AFTER UPDATE OF revision,active ON product_catalogue
WHEN OLD.revision <> NEW.revision OR OLD.active <> NEW.active BEGIN
 INSERT INTO control_audit(area,subject,detail) VALUES('Catalogue',NEW.id,'Revision ' || OLD.revision || ' → ' || NEW.revision || '; active ' || OLD.active || ' → ' || NEW.active);
END;
