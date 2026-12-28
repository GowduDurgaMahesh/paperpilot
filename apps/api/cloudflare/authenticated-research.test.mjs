import test from "node:test";
import assert from "node:assert/strict";
import {createAuthenticatedResearchGateway} from "./authenticated-research.mjs";
test("research gateway fails closed before invoking downstream worker",async()=>{
 let calls=0;
 const downstream={fetch:async()=>{calls++;return Response.json({ok:true});}};
 const client={auth:{getUser:async token=>token==="valid"?{data:{user:{id:"fictional-user",is_anonymous:false}}}:{error:true}}};
 const gateway=createAuthenticatedResearchGateway(downstream,client);
 for(const path of ["/api/research-quality/analyze","/api/research-gaps/analyze","/api/documents/audit-structure","/api/citation-consistency/analyze","/api/citation-style-validation/analyze","/api/academic-sources/search"]){
 for(const headers of [{},{"X-User-Id":"fictional-user"},{Authorization:"Bearer invalid"}]){
 const response=await gateway.fetch(new Request("https://example.test"+path,{method:"POST",headers}),{});
 assert.equal(response.status,401);
 assert.equal(response.headers.get("Cache-Control"),"no-store");
 }
 }
 assert.equal(calls,0);
 assert.equal((await gateway.fetch(new Request("https://example.test/api/research-quality/analyze",{headers:{Authorization:"Bearer valid"}}),{})).status,200);
 assert.equal(calls,1);
 assert.equal((await gateway.fetch(new Request("https://example.test/api/health"),{})).status,200);
 assert.equal(calls,2);
 const unavailable=createAuthenticatedResearchGateway(downstream,null);
 assert.equal((await unavailable.fetch(new Request("https://example.test/api/research-quality/analyze",{headers:{Authorization:"Bearer valid"}}),{})).status,401);
 assert.equal(calls,2);
});
