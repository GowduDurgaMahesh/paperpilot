import pathlib
import sqlite3
import unittest

class RateTests(unittest.TestCase):
    def setUp(self):
        self.db=sqlite3.connect(":memory:")
        for path in sorted((pathlib.Path(__file__).resolve().parents[1]/"migrations").glob("*.sql")):
            self.db.executescript(path.read_text())
    def tearDown(self):
        self.db.close()
    def attempt(self,bucket,limit):
        return self.db.execute("INSERT INTO auth_rate_limits(bucket,expires_at,attempts) VALUES (?,300,1) ON CONFLICT(bucket) DO UPDATE SET attempts=attempts+1 WHERE attempts<?",(bucket,limit)).rowcount
    def test_limit(self):
        self.assertEqual([self.attempt('a',10) for _ in range(12)],[1]*10+[0]*2)
    def test_independent_buckets(self):
        self.attempt('a',1)
        self.assertEqual(self.attempt('b',1),1)
        self.assertEqual(self.attempt('a',1),0)
    def test_bounded_cleanup(self):
        self.db.executemany("INSERT INTO auth_rate_limits VALUES (?,300,1)",[(str(i),) for i in range(501)])
        self.db.execute("INSERT INTO auth_rate_limits VALUES ('active',600,1)")
        self.db.execute("DELETE FROM auth_rate_limits WHERE bucket IN (SELECT bucket FROM auth_rate_limits WHERE expires_at<=300 ORDER BY expires_at LIMIT 500)")
        self.assertEqual(self.db.execute("SELECT count(*) FROM auth_rate_limits").fetchone()[0],2)
        self.assertIsNotNone(self.db.execute("SELECT bucket FROM auth_rate_limits WHERE bucket='active'").fetchone())
