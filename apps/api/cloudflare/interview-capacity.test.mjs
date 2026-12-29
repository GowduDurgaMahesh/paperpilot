import {test} from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {createRevisionGuard} from "./interview-revision-guard.mjs";
import {cleanupInterviewMetadata} from "./interview-cleanup.mjs";
test("atomic session caps and expired metadata cleanup",async()=>{const sql=new DatabaseSync(":memory:");sql.exec(readFileSync(new URL("./interview-replay-proposal.sql",import.meta.url),"utf8"));const db={prepare(q){return {bind(...args){return {async first(){return sql.prepare(q).get(...args)},async run(){return sql.prepare(q).run(...args)}}}}}};try{let now=0;const guard=createRevisionGuard(db,()=>now);const results=await Promise.allSettled(Array.from({length:8},()=>guard.create({sub:"a"})));assert.equal(results.filter(r=>r.status==="fulfilled").length,5);for(let i=0;i<95;i++)await guard.create({sub:"user-"+i});await assert.rejects(guard.create({sub:"extra"}),/INTERVIEW_CAPACITY_REACHED/);now=1800001;await guard.create({sub:"a"});await guard.cleanup();assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM interview_revision_guard").get().n,1);await cleanupInterviewMetadata({DB:db});assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM interview_revision_guard").get().n,0);}finally{sql.close();}});
