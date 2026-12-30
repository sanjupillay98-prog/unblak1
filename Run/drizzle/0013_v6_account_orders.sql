CREATE TABLE customer_order_accounts (
 order_id TEXT PRIMARY KEY REFERENCES customer_orders(id),
 account_id TEXT NOT NULL REFERENCES customer_accounts(id),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX customer_order_accounts_owner ON customer_order_accounts(account_id,order_id);
