import {test} from "node:test";
import assert from "node:assert/strict";
import {createInterviewRegistry} from "./interview-ownership.mjs";
test("owner isolation and expiry",()=>{let time=0;const r=createInterviewRegistry(()=>time),a={sub:"a"},b={sub:"b"},service={fictional:true};const id=r.create(a,service);assert.equal(r.get(b,id),null);assert.equal(r.delete(b,id),false);assert.equal(r.get(a,id),service);assert.throws(()=>r.get(null,id));time=1800000;assert.equal(r.get(a,id),null);const next=r.create(a,service);assert.equal(r.delete(a,next),true);assert.equal(r.get(a,next),null);});
test("bounded capacity",()=>{const r=createInterviewRegistry(),a={sub:"a"};for(let i=0;i<100;i++)r.create(a,{});assert.throws(()=>r.create(a,{}),/CAPACITY/);});
