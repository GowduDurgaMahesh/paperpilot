-- Local proposal only. Never apply to production without approval.
CREATE TABLE professor_verifications (
 user_id TEXT PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
 institutional_email TEXT NOT NULL CHECK(length(trim(institutional_email)) BETWEEN 3 AND 254),
 institution TEXT NOT NULL CHECK(length(trim(institution)) BETWEEN 1 AND 200),
 email_verified_at INTEGER NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected','revoked')),
 reviewed_by TEXT,
 reviewed_at INTEGER,
 CHECK((status='pending' AND reviewed_by IS NULL AND reviewed_at IS NULL) OR (status<>'pending' AND reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL))
);
CREATE TABLE manuscript_versions (
 id TEXT PRIMARY KEY,
 project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 title TEXT NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 300),
 abstract TEXT NOT NULL DEFAULT '',
 full_text TEXT NOT NULL CHECK(length(full_text) BETWEEN 1 AND 2000000),
 created_at INTEGER NOT NULL
);
CREATE TRIGGER manuscript_versions_immutable BEFORE UPDATE ON manuscript_versions
BEGIN SELECT RAISE(ABORT,'Immutable manuscript version'); END;
CREATE TABLE professor_review_grants (
 id TEXT PRIMARY KEY,
 version_id TEXT NOT NULL REFERENCES manuscript_versions(id) ON DELETE CASCADE,
 professor_id TEXT NOT NULL REFERENCES professor_verifications(user_id) ON DELETE CASCADE,
 created_at INTEGER NOT NULL,
 revoked_at INTEGER,
 CHECK(revoked_at IS NULL OR revoked_at>=created_at)
);
CREATE UNIQUE INDEX professor_review_active_grant ON professor_review_grants(version_id,professor_id) WHERE revoked_at IS NULL;
CREATE INDEX manuscript_versions_project ON manuscript_versions(project_id);
CREATE INDEX professor_review_recipient ON professor_review_grants(professor_id);
