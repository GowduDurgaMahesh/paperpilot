CREATE TABLE auth_rate_limits (
 bucket TEXT PRIMARY KEY NOT NULL,
 expires_at INTEGER NOT NULL,
 attempts INTEGER NOT NULL CHECK(attempts BETWEEN 1 AND 100)
);
CREATE INDEX auth_rate_limits_expiry ON auth_rate_limits(expires_at);
