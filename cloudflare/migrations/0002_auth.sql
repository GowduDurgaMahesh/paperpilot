CREATE TABLE identities (
 issuer TEXT NOT NULL,
 subject TEXT NOT NULL,
 profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
 PRIMARY KEY(issuer, subject)
);
CREATE INDEX identities_profile ON identities(profile_id);
CREATE TABLE auth_nonces (
 nonce_hash TEXT PRIMARY KEY NOT NULL CHECK(length(nonce_hash)=64),
 expires_at INTEGER NOT NULL
);
CREATE INDEX auth_nonces_expiry ON auth_nonces(expires_at);
CREATE TABLE auth_sessions (
 token_hash TEXT PRIMARY KEY NOT NULL CHECK(length(token_hash)=64),
 profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
 created_at INTEGER NOT NULL,
 expires_at INTEGER NOT NULL CHECK(expires_at>created_at AND expires_at-created_at<=86400),
 revoked_at INTEGER
);
CREATE INDEX auth_sessions_profile ON auth_sessions(profile_id);
CREATE INDEX auth_sessions_expiry ON auth_sessions(expires_at);
