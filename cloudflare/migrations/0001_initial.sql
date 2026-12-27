PRAGMA foreign_keys = ON;

CREATE TABLE profiles (
  id TEXT PRIMARY KEY NOT NULL,
  full_name TEXT NOT NULL CHECK(length(trim(full_name)) BETWEEN 1 AND 200),
  institution TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE projects (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 300),
  abstract TEXT NOT NULL DEFAULT '',
  full_text TEXT CHECK(full_text IS NULL OR length(full_text) <= 2000000),
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','submitted')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX projects_owner_updated ON projects(user_id, updated_at);
CREATE TABLE citations (
  id TEXT PRIMARY KEY NOT NULL,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK(length(trim(title)) > 0),
  authors TEXT NOT NULL DEFAULT '',
  doi TEXT,
  year INTEGER CHECK(year BETWEEN 1000 AND 2100),
  verification TEXT NOT NULL DEFAULT 'unverified' CHECK(verification IN ('unverified','metadata_matched'))
);
CREATE TABLE quality_metrics (
  id TEXT PRIMARY KEY NOT NULL,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  finding TEXT NOT NULL,
  method TEXT NOT NULL DEFAULT 'text_heuristic' CHECK(method = 'text_heuristic')
);
CREATE TABLE research_gaps (
  id TEXT PRIMARY KEY NOT NULL,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  verification TEXT NOT NULL DEFAULT 'not_verified_against_literature' CHECK(verification = 'not_verified_against_literature')
);
CREATE TABLE audit_logs (
  id TEXT PRIMARY KEY NOT NULL,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK(action IN ('create','update','review','export')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX citations_project ON citations(project_id);
CREATE INDEX metrics_project ON quality_metrics(project_id);
CREATE INDEX gaps_project ON research_gaps(project_id);
CREATE INDEX audit_project ON audit_logs(project_id, created_at);
