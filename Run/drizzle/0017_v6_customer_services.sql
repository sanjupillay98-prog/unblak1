CREATE TABLE concierge_requests (
 id TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES customer_accounts(id) ON DELETE CASCADE,
 subject TEXT NOT NULL CHECK(length(subject) BETWEEN 1 AND 100), message TEXT NOT NULL CHECK(length(message) BETWEEN 10 AND 1200),
 reply TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','answered','closed')),
 revision INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX concierge_account ON concierge_requests(account_id,created_at);
CREATE TABLE restock_watches (
 account_id TEXT NOT NULL REFERENCES customer_accounts(id) ON DELETE CASCADE, product_id TEXT NOT NULL REFERENCES product_catalogue(id), size TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(account_id,product_id,size)
);
CREATE TABLE release_announcements (
 id INTEGER PRIMARY KEY CHECK(id=1), title TEXT NOT NULL DEFAULT '', body TEXT NOT NULL DEFAULT '', release_at INTEGER NOT NULL DEFAULT 0,
 enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN (0,1)), revision INTEGER NOT NULL DEFAULT 0
);
INSERT INTO release_announcements(id) VALUES(1);
