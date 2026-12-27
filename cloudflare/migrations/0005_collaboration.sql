CREATE TABLE professor_verifications (
 profile_id TEXT PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','verified','rejected')),
 requested_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE project_shares (
 project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 professor_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
 PRIMARY KEY(project_id,professor_id)
);
CREATE INDEX shares_professor ON project_shares(professor_id);
