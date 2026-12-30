import assert from "node:assert/strict";
import {handle} from "./index.ts";
let verified=true,allowed=true,broken=false,calls=0,requests=0;
globalThis.Deno={env:{get:key=>key==="SUPABASE_URL"?"https://fixture.invalid":key==="SUPABASE_ANON_KEY"?"public":undefined}};
globalThis.Supabase={ai:{Session:class{
 constructor(name){assert.equal(name,"gte-small")}
 async run(input){
  calls++;
  if(broken)return [NaN];
  const out=Array(384).fill(0);
  out[input.startsWith("Experimental")||input.startsWith("Fiction")?0:1]=1;
  return out;
 }
}}};
globalThis.fetch=async(url,init)=>{
 assert.equal(init.headers.authorization,"Bearer sample");
 if(url==="https://fixture.invalid/auth/v1/user")return Response.json({id:"fake",role:"authenticated",is_anonymous:!verified});
 assert.equal(url,"https://fixture.invalid/rest/v1/rpc/reserve_paperpilot_interview");
 assert.equal(init.body,"{}");
 requests++;
 return Response.json(allowed);
};
const consent={accepted:true,provider:"gte-small",at:Date.now(),policy:"interview-v1"};
function run(fields={},headers={}){
 return handle(new Request("https://fixture.invalid/functions/v1/paperpilot-interview/api/interviews/next",{
 method:"POST",headers:{"Content-Type":"application/json",authorization:"Bearer sample",...headers},
 body:JSON.stringify({input:"Fictional study",turn:0,consent,...fields})}));
}
assert.equal((await run({},{origin:"https://example.invalid"})).status,403);
assert.equal((await run({},{authorization:""})).status,401);
verified=false;
assert.equal((await run()).status,401);
verified=true;
for(const c of [null,{...consent,at:0},{...consent,provider:"other"},{...consent,accepted:false}]){
 assert.equal((await run({consent:c})).status,403);
}
for(const fields of [{turn:3},{input:" "},{input:"a".repeat(1201)}])assert.equal((await run(fields)).status,400);
assert.equal((await run({input:"a".repeat(9000)})).status,413);
assert.equal(requests,0);
allowed=false;
assert.equal((await run()).status,429);
assert.equal(calls,0);
allowed=true;
for(const turn of [0,1,2]){
 const r=await run({turn});
 assert.equal(r.headers.get("cache-control"),"no-store");
 assert.deepEqual(await r.json(),{choice:turn===0?1:0,model:"gte-small",turn,persisted:false});
}
broken=true;
assert.equal((await run()).status,503);
console.log("Interview access, limits, privacy, ranking and model failure passed");

