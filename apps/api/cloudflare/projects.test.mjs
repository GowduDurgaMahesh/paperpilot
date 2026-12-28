import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { getOwnedProject } from "./projects.mjs";
test("owner-scoped lookup with real SQLite and bound parameters", async () => {
 const db=new DatabaseSync(":memory:");
 try {
 db.exec("CREATE TABLE projects(id TEXT PRIMARY KEY,user_id TEXT,title TEXT,abstract TEXT,full_text TEXT,status TEXT,created_at TEXT,updated_at TEXT); INSERT INTO projects VALUES ('p','a','Test','','Synthetic manuscript','draft','','');");
 const binding={prepare(sql){return {bind(...args){return {first:async()=>db.prepare(sql).get(...args)}}}}};
 assert.equal((await getOwnedProject(binding,{sub:"a"},"p")).id,"p");
 assert.equal((await getOwnedProject(binding,{sub:"a"},"p")).full_text,"Synthetic manuscript");
 assert.equal(await getOwnedProject(binding,{sub:"b"},"p"),null);
 assert.equal(await getOwnedProject(binding,{sub:"a"},"' OR 1=1 --"),null);
 await assert.rejects(getOwnedProject(binding,null,"p"),TypeError);
 await assert.rejects(getOwnedProject(binding,{sub:" "},"p"),TypeError);
 } finally {db.close();}
});
