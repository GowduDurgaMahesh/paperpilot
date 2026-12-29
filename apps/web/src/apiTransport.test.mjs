import test from "node:test";
import assert from "node:assert/strict";
import {createApiTransport} from "./apiTransport.ts";
test("rejects missing tokens and unsafe paths without network",async()=>{
 const original=globalThis.fetch;
 globalThis.fetch=()=>{throw Error("unexpected network");};
 try{
  await assert.rejects(createApiTransport(async()=>null)("/api/health"),/Authentication required/);
  for(const path of ["https://example.com/api/health","//example.com/api/health","/api/../secret","/api/x?redirect=y"])
   await assert.rejects(createApiTransport(async()=>"fixture")(path),/Invalid API route/);
 }finally{globalThis.fetch=original;}
});
test("attaches current token and preserves request body",async()=>{
 const original=globalThis.fetch;let token="fixture-one";const seen=[];
 globalThis.fetch=async(path,init)=>{seen.push({path,init});return new Response("ok");};
 try{
  const request=createApiTransport(async()=>token);
  await request("/api/documents/extract",{method:"POST",body:"fictional",headers:{"Content-Type":"text/plain",Authorization:"wrong"}});
  token="fixture-two";await request("/api/health");
  assert.equal(seen[0].init.headers.get("Authorization"),"Bearer fixture-one");
  assert.equal(seen[1].init.headers.get("Authorization"),"Bearer fixture-two");
  assert.equal(seen[0].init.body,"fictional");
  assert.equal(seen[0].init.redirect,"error");
  assert.equal(seen[0].init.credentials,"omit");
  assert.equal(seen[0].init.cache,"no-store");
 }finally{globalThis.fetch=original;}
});
