CREATE TABLE customer_accounts (
 id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, password_salt TEXT NOT NULL,
 password_hash TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE customer_sessions (
 token_hash TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES customer_accounts(id) ON DELETE CASCADE,
 expires_at INTEGER NOT NULL
);
CREATE INDEX customer_sessions_expiry ON customer_sessions(expires_at);
CREATE TABLE customer_wardrobe (
 account_id TEXT NOT NULL REFERENCES customer_accounts(id) ON DELETE CASCADE,
 product_id TEXT NOT NULL REFERENCES product_catalogue(id),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(account_id,product_id)
);
CREATE TABLE customer_auth_throttle (bucket INTEGER PRIMARY KEY, attempts INTEGER NOT NULL);
