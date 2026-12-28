import {test} from "node:test";
import assert from "node:assert/strict";
import {createDocumentGateway} from "./document-gateway.mjs";
const auth={auth:{async getUser(token){return token==="valid"?{data:{user:{id:"fixture",is_anonymous:false}}}:{error:true};}}};
test("authentication precedes extraction; exceptions are redacted",async()=>{
 let calls=0;
 const gateway=createDocumentGateway(async()=>{calls++;throw Error("private fixture");},auth);
 const url="https://example.invalid/api/documents/extract";
 for(const headers of [{},{"Authorization":"Bearer invalid"},{"X-User-Id":"fixture"}]){
  assert.equal((await gateway.fetch(new Request(url,{method:"POST",headers,body:"fixture"}))).status,401);
 }
 assert.equal(calls,0);
 assert.equal((await gateway.fetch(new Request(url,{headers:{Authorization:"Bearer valid"}}))).status,405);
 assert.equal(calls,0);
 const result=await gateway.fetch(new Request(url,{method:"POST",headers:{Authorization:"Bearer valid"},body:"fixture"}));
 assert.equal(result.status,500);assert.equal(calls,1);assert.ok(!(await result.text()).includes("private fixture"));
});
test("valid identity reaches injected extractor",async()=>{
 const gateway=createDocumentGateway(async()=>Response.json({privacy:{persisted:false}}),auth);
 const r=await gateway.fetch(new Request("https://example.invalid/api/documents/extract",{method:"POST",headers:{Authorization:"Bearer valid"}}));
 assert.equal(r.status,200);assert.equal((await r.json()).privacy.persisted,false);
});
