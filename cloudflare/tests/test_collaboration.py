import pathlib
import sqlite3
import unittest

class CollaborationTests(unittest.TestCase):
    def setUp(self):
        self.db=sqlite3.connect(":memory:")
        for p in sorted((pathlib.Path(__file__).resolve().parents[1]/"migrations").glob("*.sql")):
            self.db.executescript(p.read_text())
        self.db.executemany("INSERT INTO profiles(id,full_name) VALUES (?,?)",[('owner','Owner'),('prof','Professor'),('other','Other')])
        self.db.execute("INSERT INTO projects(id,user_id,title) VALUES ('p','owner','Fictional')")
        self.db.execute("INSERT INTO professor_verifications(profile_id) VALUES ('prof')")
    def tearDown(self):
        self.db.close()
    def share(self,owner):
        return self.db.execute("INSERT INTO project_shares SELECT p.id,v.profile_id FROM projects p,professor_verifications v WHERE p.id='p' AND p.user_id=? AND v.profile_id='prof' AND v.status='verified' ON CONFLICT DO NOTHING",(owner,)).rowcount
    def read(self,user):
        return self.db.execute("SELECT id FROM projects WHERE id='p' AND (user_id=? OR EXISTS(SELECT 1 FROM project_shares s JOIN professor_verifications v ON v.profile_id=s.professor_id WHERE s.project_id=projects.id AND s.professor_id=? AND v.status='verified'))",(user,user)).fetchone()
    def test_private_and_consent(self):
        self.assertIsNone(self.read('prof'))
        self.assertEqual(self.share('owner'),0)
        self.db.execute("UPDATE professor_verifications SET status='verified' WHERE profile_id='prof'")
        self.assertEqual(self.share('other'),0)
        self.assertEqual(self.share('owner'),1)
        self.assertEqual(self.read('prof'),('p',))
        self.assertIsNone(self.read('other'))
        self.db.execute("DELETE FROM project_shares")
        self.assertIsNone(self.read('prof'))
    def test_verification_revocation(self):
        self.db.execute("UPDATE professor_verifications SET status='verified'")
        self.share('owner')
        self.db.execute("UPDATE professor_verifications SET status='rejected'")
        self.assertIsNone(self.read('prof'))
