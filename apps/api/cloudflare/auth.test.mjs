import test from "node:test";
import assert from "node:assert/strict";
import { authenticate } from "./auth.mjs";
const request = (value) => new Request("https://example.test",{headers:value?{Authorization:value,"X-User-Id":"attacker"}:{}});
test("trusted provider determines identity",async()=>{
 const client={auth:{getUser:async(token)=>{assert.equal(token,"valid");return {data:{user:{id:"owner",is_anonymous:false}},error:null};}}};
 assert.deepEqual(await authenticate(request("Bearer valid"),client),{sub:"owner"});
});
test("missing malformed and rejected tokens fail closed",async()=>{
 const client={auth:{getUser:async()=>({error:{message:"invalid"}})}};
 for(const value of [null,"Basic x","Bearer x y","Bearer invalid"]) assert.equal(await authenticate(request(value),client),null);
});
test("anonymous and unavailable provider rejected",async()=>{
 assert.equal(await authenticate(request("Bearer x"),{auth:{getUser:async()=>({data:{user:{id:"a",is_anonymous:true}}})}}),null);
 assert.equal(await authenticate(request("Bearer x"),{auth:{getUser:async()=>{throw Error("offline")}}}),null);
});
