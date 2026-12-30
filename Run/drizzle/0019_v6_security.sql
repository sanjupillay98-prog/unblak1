CREATE TABLE local_admin_sessions (
 token_hash TEXT PRIMARY KEY CHECK(length(token_hash)=64),
 expires_at INTEGER NOT NULL
);
CREATE INDEX local_admin_sessions_expiry ON local_admin_sessions(expires_at);
CREATE TABLE local_admin_login_limit (
 id INTEGER PRIMARY KEY CHECK(id=1),
 started_at INTEGER NOT NULL,
 attempts INTEGER NOT NULL CHECK(attempts BETWEEN 1 AND 9)
);
