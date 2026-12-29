import {test} from "node:test";
import assert from "node:assert/strict";
import {createConsentProof} from "./interview-consent-proof.mjs";
test("server consent receipt",async()=>{let now=1000;const c=createConsentProof(new Uint8Array(32).fill(5),{provider:"fixture",policyVersion:"1",now:()=>now});const a={sub:"a"},b={sub:"b"};await assert.rejects(c.issue(a,false),/CONSENT/);const receipt=await c.issue(a,true);assert.equal(await c.verify(a,receipt),true);assert.equal(await c.verify(b,receipt),false);assert.equal(await c.verify(a,{...receipt,consentedAt:new Date(0).toISOString()}),false);assert.equal(await c.verify(a,{...receipt,policyVersion:"2"}),false);now+=1800001;assert.equal(await c.verify(a,receipt),false);});
