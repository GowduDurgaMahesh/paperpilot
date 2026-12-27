import pathlib
import sqlite3
import unittest

class AuthTests(unittest.TestCase):
    def setUp(self):
        self.db=sqlite3.connect(":memory:")
        for path in sorted((pathlib.Path(__file__).resolve().parents[1]/"migrations").glob("*.sql")):
            self.db.executescript(path.read_text())
        self.db.execute("INSERT INTO profiles(id,full_name) VALUES ('a','Fictional')")
        self.token='a'*64
    def tearDown(self):
        self.db.close()
    def test_nonce_single_use(self):
        self.db.execute("INSERT INTO auth_nonces VALUES (?,?)",(self.token,1300))
        for expected in (1,0):
            self.assertEqual(self.db.execute("DELETE FROM auth_nonces WHERE nonce_hash=? AND expires_at>?",(self.token,1000)).rowcount,expected)
    def test_expired_nonce(self):
        self.db.execute("INSERT INTO auth_nonces VALUES (?,?)",(self.token,1000))
        self.assertEqual(self.db.execute("DELETE FROM auth_nonces WHERE nonce_hash=? AND expires_at>?",(self.token,1000)).rowcount,0)
    def test_session_expiry_and_revocation(self):
        self.db.execute("INSERT INTO auth_sessions(token_hash,profile_id,created_at,expires_at) VALUES (?,'a',1000,2000)",(self.token,))
        query="SELECT profile_id FROM auth_sessions WHERE token_hash=? AND revoked_at IS NULL AND expires_at>? AND created_at<=?"
        self.assertEqual(self.db.execute(query,(self.token,1500,1500)).fetchone(),('a',))
        self.assertIsNone(self.db.execute(query,(self.token,2000,2000)).fetchone())
        self.db.execute("UPDATE auth_sessions SET revoked_at=1600 WHERE token_hash=?",(self.token,))
        self.assertIsNone(self.db.execute(query,(self.token,1700,1700)).fetchone())
    def test_invalid_session_lifetime(self):
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute("INSERT INTO auth_sessions(token_hash,profile_id,created_at,expires_at) VALUES (?,'a',1000,100000)",(self.token,))
