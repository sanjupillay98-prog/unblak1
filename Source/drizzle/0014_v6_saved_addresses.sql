CREATE TABLE customer_saved_addresses (
 id TEXT PRIMARY KEY,
 account_id TEXT NOT NULL REFERENCES customer_accounts(id) ON DELETE CASCADE,
 label TEXT NOT NULL,
 name TEXT NOT NULL,
 email TEXT NOT NULL,
 phone TEXT NOT NULL,
 address TEXT NOT NULL,
 city TEXT NOT NULL,
 state TEXT NOT NULL,
 pincode TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX customer_saved_addresses_owner ON customer_saved_addresses(account_id,created_at,id);
