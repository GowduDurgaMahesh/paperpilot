import test from "node:test";
import assert from "node:assert/strict";
import secure,{createSecureResearchWorker} from "./secure-research-worker.ts";
const path="https://example.test/api/research-quality/analyze";
function request(token){return new Request(path,{method:"POST",headers:{"Content-Type":"application/json",...(token?{Authorization:"Bearer "+token}:{})},body:JSON.stringify({documentText:"Fictional manuscript. Abstract. Methods. Results."})});}
test("default Worker denies access without configured provider",async()=>{
 assert.equal((await secure.fetch(request("valid"),{})).status,401);
});
test("composed Worker verifies identity before analysis",async()=>{
 const client={auth:{getUser:async token=>token==="fictional"?{data:{user:{id:"fictional-user",is_anonymous:false}}}:{error:true}}};
 const worker=createSecureResearchWorker(client);
 assert.equal((await worker.fetch(request(),{})).status,401);
 assert.equal((await worker.fetch(request("invalid"),{})).status,401);
 const response=await worker.fetch(request("fictional"),{});
 assert.equal(response.status,200);
 const result=await response.json();
 assert.equal(result.report.reportType,"research_quality_review");
 assert.equal(result.privacy.persisted,false);
});
