import {test} from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {createInterviewBudget} from "./interview-budget.mjs";
test("budget reservation",async()=>{const sql=new DatabaseSync(":memory:");try{sql.exec(readFileSync(new URL("./interview-budget-proposal.sql",import.meta.url),"utf8"));const db={prepare(q){return {bind(...args){return {async first(){return sql.prepare(q).get(...args)},async run(){return sql.prepare(q).run(...args)}}}}}};let now=0;const b=createInterviewBudget(db,{dailyLimit:10,now:()=>now});assert.equal(await b.reserve(11),false);assert.equal(await b.reserve(0),false);assert.equal((await Promise.all(Array.from({length:8},()=>b.reserve(3)))).filter(Boolean).length,3);assert.equal(await b.reserve(1),true);assert.equal(await b.reserve(1),false);now=86400000;assert.equal(await b.reserve(10),true);await b.cleanup();assert.equal(sql.prepare("SELECT COUNT(*) n FROM interview_daily_budget").get().n,1);}finally{sql.close();}});
