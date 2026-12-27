import pathlib
import sqlite3
import unittest

class SchemaTests(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.db.executescript((pathlib.Path(__file__).resolve().parents[1] / "migrations/0001_initial.sql").read_text())
        self.db.execute("INSERT INTO profiles(id,full_name) VALUES ('a','Example A'),('b','Example B')")
        self.db.execute("INSERT INTO projects(id,user_id,title) VALUES ('p','a','Fictional paper')")

    def tearDown(self):
        self.db.close()

    def test_owner_scoped_query(self):
        self.assertEqual(self.db.execute("SELECT id FROM projects WHERE id=? AND user_id=?", ('p','b')).fetchall(), [])
        self.assertEqual(self.db.execute("SELECT id FROM projects WHERE id=? AND user_id=?", ('p','a')).fetchall(), [('p',)])

    def test_invalid_owner_and_blank_title(self):
        for owner,title in [('missing','Example'),('a','  ')]:
            with self.assertRaises(sqlite3.IntegrityError):
                self.db.execute("INSERT INTO projects(id,user_id,title) VALUES ('q',?,?)", (owner,title))

    def test_unverified_defaults_and_constraints(self):
        self.db.execute("INSERT INTO citations(id,project_id,title) VALUES ('c','p','Example')")
        self.assertEqual(self.db.execute("SELECT verification FROM citations").fetchone(), ('unverified',))
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute("UPDATE citations SET verification='scientifically_verified'")
        self.db.execute("INSERT INTO research_gaps(id,project_id,description) VALUES ('g','p','Example')")
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute("UPDATE research_gaps SET verification='verified'")

    def test_cascade(self):
        self.db.execute("INSERT INTO citations(id,project_id,title) VALUES ('c','p','Example')")
        self.db.execute("INSERT INTO quality_metrics(id,project_id,category,finding) VALUES ('m','p','structure','Example')")
        self.db.execute("INSERT INTO research_gaps(id,project_id,description) VALUES ('g','p','Example')")
        self.db.execute("INSERT INTO audit_logs(id,project_id,action) VALUES ('l','p','create')")
        self.db.execute("DELETE FROM profiles WHERE id='a'")
        for table in ('projects','citations','quality_metrics','research_gaps','audit_logs'):
            self.assertEqual(self.db.execute("SELECT count(*) FROM "+table).fetchone(), (0,))

if __name__ == "__main__":
    unittest.main()
