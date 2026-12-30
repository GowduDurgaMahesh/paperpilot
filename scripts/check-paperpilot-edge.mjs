import assert from "node:assert/strict";
const base = "https://lntjsetbbnbiisqzhwix.supabase.co/functions/v1/paperpilot/api/";
const origin = "https://gowdudurgamahesh.github.io";
async function check(path,status,headers={},method="GET"){
  const res=await fetch(base+path,{method,headers:{origin,...headers},signal:AbortSignal.timeout(20000),redirect:"error"});
  console.log(method,path,res.status);
  assert.equal(res.status,status);
  if(headers.origin===undefined)assert.equal(res.headers.get("access-control-allow-origin"),origin);
  return res;
}
assert.equal((await (await check("health",200)).json()).ok,true);
await check("projects",204,{"access-control-request-method":"PUT","access-control-request-headers":"authorization,apikey,content-type"},"OPTIONS");
await check("projects",401);
await check("projects",401,{authorization:"Bearer fictional"});
await check("documents/extract",401,{},"POST");
await check("projects",403,{origin:"https://example.invalid"});
