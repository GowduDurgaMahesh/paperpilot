CREATE TABLE professor_decisions (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
 previous_status TEXT NOT NULL,
 new_status TEXT NOT NULL,
 decided_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER professor_decision_audit AFTER UPDATE OF status ON professor_verifications
WHEN OLD.status <> NEW.status
BEGIN
 INSERT INTO professor_decisions(profile_id,previous_status,new_status) VALUES(NEW.profile_id,OLD.status,NEW.status);
 DELETE FROM project_shares WHERE professor_id=NEW.profile_id AND NEW.status <> 'verified';
END;
