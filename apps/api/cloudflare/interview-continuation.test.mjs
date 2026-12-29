import {test} from "node:test";
import assert from "node:assert/strict";
import {createContinuation} from "./interview-continuation.mjs";
test("signed metadata is owner-bound and expires",async()=>{let time=0;const c=await createContinuation(new Uint8Array(32).fill(1),()=>time);const a={sub:"a"};const token=await c.issue(a,"fiction",2);assert.deepEqual(await c.verify(a,token),{sessionId:"fiction",revision:2});assert.equal(await c.verify({sub:"b"},token),null);assert.equal(await c.verify(a,"x"+token),null);const other=await createContinuation(new Uint8Array(32).fill(2),()=>time);assert.equal(await other.verify(a,token),null);time=1800000;assert.equal(await c.verify(a,token),null);});
test("reject weak key and invalid revision",async()=>{await assert.rejects(createContinuation(new Uint8Array(4)));const c=await createContinuation(new Uint8Array(32).fill(1));await assert.rejects(c.issue({sub:"a"},"fiction",101));});
