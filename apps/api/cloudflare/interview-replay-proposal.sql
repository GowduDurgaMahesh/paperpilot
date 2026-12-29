-- PROPOSAL ONLY. Do not apply to production without approval.
-- No manuscript, questions, answers, or continuation tokens stored.
CREATE TABLE interview_revision_guard (
 session_id TEXT PRIMARY KEY NOT NULL,
 owner_id TEXT NOT NULL,
 revision INTEGER NOT NULL DEFAULT 0 CHECK(revision BETWEEN 0 AND 100),
 expires_at INTEGER NOT NULL,
 lease_id TEXT,
 lease_until INTEGER,
 CHECK((lease_id IS NULL) = (lease_until IS NULL))
);
CREATE INDEX interview_revision_expiry ON interview_revision_guard(expires_at);
-- Atomic claim (bind lease ID, lease expiry, session ID, owner ID, expected revision, current time, current time):
-- UPDATE interview_revision_guard SET lease_id=?, lease_until=?
-- WHERE session_id=? AND owner_id=? AND revision=? AND expires_at>?
-- AND (lease_id IS NULL OR lease_until<=?) AND revision<100 RETURNING revision;
-- Commit only with matching unexpired lease and revision; increment revision and clear lease.
-- Failed provider calls must release only their own lease.
-- Expired records require explicit cleanup; expiry alone does not physically delete data.
