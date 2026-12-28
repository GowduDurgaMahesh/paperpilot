import sqlite3
import unittest
from pathlib import Path

class VerificationAudit(unittest.TestCase):
    def test_revocation_and_reapproval(self):
        db=sqlite3.connect(":memory:")
        self.addCleanup(db.close)
        db.execute("PRAGMA foreign_keys=ON")
        for path in sorted((Path(__file__).resolve().parents[1]/"migrations").glob("*.sql")):
            db.executescript(path.read_text())
        db.execute("INSERT INTO profiles(id) VALUES ('owner'),('prof')")
        db.execute("INSERT INTO projects(id,user_id,title) VALUES ('project','owner','Test')")
        db.execute("INSERT INTO professor_verifications(profile_id,status) VALUES ('prof','verified')")
        db.execute("INSERT INTO project_shares VALUES ('project','prof')")
        db.execute("UPDATE professor_verifications SET status='rejected' WHERE profile_id='prof'")
        db.execute("UPDATE professor_verifications SET status='verified' WHERE profile_id='prof'")
        self.assertEqual(db.execute("SELECT count(*) FROM project_shares").fetchone()[0],0)
        self.assertEqual(db.execute("SELECT count(*) FROM professor_decisions").fetchone()[0],2)
