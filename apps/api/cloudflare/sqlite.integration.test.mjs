import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import worker from "./worker.mjs";

test("isolated SQLite binding and project ownership constraints", async () => {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec(`PRAGMA foreign_keys=ON;
      CREATE TABLE profiles (id TEXT PRIMARY KEY NOT NULL, full_name TEXT NOT NULL CHECK(length(trim(full_name)) BETWEEN 1 AND 200), institution TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
      CREATE TABLE projects (id TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE, title TEXT NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 300), abstract TEXT NOT NULL DEFAULT '', full_text TEXT CHECK(full_text IS NULL OR length(full_text) <= 2000000), status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','submitted')), created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
      CREATE INDEX projects_owner_updated ON projects(user_id, updated_at);
      INSERT INTO profiles(id,full_name) VALUES ('a','Test A'),('b','Test B');
      INSERT INTO projects(id,user_id,title) VALUES ('p','a','Fictional research');
    `);
    const env = { DB: { prepare(sql) { return { first: async () => db.prepare(sql).get() }; } } };
    const response = await worker.fetch(new Request("https://example.test/api/health"),env);
    assert.equal(response.status,200);
    assert.equal((await response.json()).database,"reachable");
    assert.throws(()=>db.prepare("INSERT INTO projects(id,user_id,title) VALUES (?,?,?)").run("orphan","missing","Test"));
    assert.throws(()=>db.prepare("UPDATE projects SET status=? WHERE id=?").run("invalid","p"));
    assert.equal(db.prepare("SELECT id FROM projects WHERE id=? AND user_id=?").get("p","b"),undefined);
    assert.equal(db.prepare("SELECT id FROM projects WHERE id=? AND user_id=?").get("p","a").id,"p");
    db.prepare("DELETE FROM profiles WHERE id=?").run("a");
    assert.equal(db.prepare("SELECT COUNT(*) AS total FROM projects").get().total,0);
  } finally { db.close(); }
});
