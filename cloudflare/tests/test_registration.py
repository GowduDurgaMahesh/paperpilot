import pathlib
import sqlite3
import unittest

class RegistrationTests(unittest.TestCase):
    def setUp(self):
        self.db=sqlite3.connect(":memory:")
        for path in sorted((pathlib.Path(__file__).resolve().parents[1]/"migrations").glob("*.sql")):
            self.db.executescript(path.read_text())
    def tearDown(self):
        self.db.close()
    def register(self,subject,profile):
        self.db.execute("INSERT INTO account_registrations VALUES ('https://accounts.google.com',?,?) ON CONFLICT(issuer,subject) DO NOTHING",(subject,profile))
    def test_registration_and_duplicate(self):
        self.register('fictional','a')
        self.register('fictional','b')
        self.assertEqual(self.db.execute("SELECT id,full_name FROM profiles").fetchall(),[('a','New researcher')])
        self.assertEqual(self.db.execute("SELECT profile_id FROM identities").fetchall(),[('a',)])
    def test_distinct_identities(self):
        self.register('one','a')
        self.register('two','b')
        self.assertEqual(self.db.execute("SELECT count(*) FROM profiles").fetchone()[0],2)
    def test_cascade(self):
        self.register('one','a')
        self.db.execute("DELETE FROM profiles WHERE id='a'")
        for table in ('identities','account_registrations'):
            self.assertEqual(self.db.execute("SELECT count(*) FROM "+table).fetchone()[0],0)
    def test_conflict_rolls_back(self):
        self.db.execute("INSERT INTO profiles(id,full_name) VALUES ('a','Existing')")
        with self.assertRaises(sqlite3.IntegrityError):
            self.register('one','a')
        self.assertEqual(self.db.execute("SELECT count(*) FROM account_registrations").fetchone()[0],0)
