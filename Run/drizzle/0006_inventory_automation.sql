CREATE TRIGGER inventory_check_before_order_item
BEFORE INSERT ON customer_order_items
WHEN (
  SELECT inventory_reserved
  FROM customer_orders
  WHERE id = NEW.order_id
) = 1
BEGIN
  SELECT CASE
    WHEN COALESCE(
      (
        SELECT stock
        FROM inventory
        WHERE product_id = NEW.product_id
        AND size = NEW.size
      ), 0
    ) < NEW.quantity
    THEN RAISE(ABORT, 'INSUFFICIENT_STOCK')
  END;
END;

CREATE TRIGGER inventory_deduct_after_order_item
AFTER INSERT ON customer_order_items
WHEN (
  SELECT inventory_reserved
  FROM customer_orders
  WHERE id = NEW.order_id
) = 1
BEGIN
  UPDATE inventory
  SET stock = stock - NEW.quantity,
      updated_at = CURRENT_TIMESTAMP
  WHERE product_id = NEW.product_id
  AND size = NEW.size;
END;

CREATE TRIGGER inventory_restore_on_cancellation
AFTER UPDATE OF status ON customer_orders
WHEN NEW.status = 'Cancelled'
AND OLD.status IN ('New', 'Packed')
AND OLD.inventory_reserved = 1
BEGIN
  UPDATE inventory
  SET stock = stock + (
    SELECT SUM(quantity)
    FROM customer_order_items
    WHERE order_id = NEW.id
    AND product_id = inventory.product_id
    AND size = inventory.size
  ),
  updated_at = CURRENT_TIMESTAMP
  WHERE EXISTS (
    SELECT 1
    FROM customer_order_items
    WHERE order_id = NEW.id
    AND product_id = inventory.product_id
    AND size = inventory.size
  );

  UPDATE customer_orders
  SET inventory_reserved = 0
  WHERE id = NEW.id;
END;