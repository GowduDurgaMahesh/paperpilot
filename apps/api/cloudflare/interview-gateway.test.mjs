import {test} from "node:test";
import assert from "node:assert/strict";
import {createInterviewGateway} from "./interview-gateway.mjs";
const gateway=createInterviewGateway({auth:{async getUser(token){return token==="valid"?{data:{user:{id:"fixture",is_anonymous:false}}}:{error:true};}}});
const base="https://example.invalid/api/interviews";
function start(token,consent){return gateway.fetch(new Request(base+"/start",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({filename:"fiction.pdf",documentText:"Fictional manuscript",consent})}));}
test("authentication and explicit consent before provider",async()=>{assert.equal((await start("invalid",true)).status,401);assert.equal((await start("valid",false)).status,403);assert.equal((await start("valid","true")).status,403);const r=await start("valid",true);assert.equal(r.status,503);assert.equal((await r.json()).error.code,"AI_PROVIDER_NOT_CONFIGURED");});
test("no sessions exposed",async()=>{for(const method of ["GET","DELETE","POST"]){const r=await gateway.fetch(new Request(base+"/fiction"+(method==="POST"?"/answers":""),{method,headers:{Authorization:"Bearer valid"}}));assert.equal(r.status,404);}});
