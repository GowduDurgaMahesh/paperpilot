import test from "node:test";
import assert from "node:assert/strict";
import {withCors} from "./cors.mjs";
test("exact origin, preflight and auth response",async()=>{
 let calls=0;const worker=withCors({fetch(){calls++;return new Response("denied",{status:401})}});
 const url="https://api.example.com/api/projects",origin="https://gowdudurgamahesh.github.io";
 const pre=await worker.fetch(new Request(url,{method:"OPTIONS",headers:{Origin:origin,"Access-Control-Request-Method":"POST"}}));
 assert.equal(pre.status,204);assert.equal(pre.headers.get("Access-Control-Allow-Origin"),origin);assert.equal(calls,0);
 const bad=await worker.fetch(new Request(url,{headers:{Origin:origin+".evil.com"}}));assert.equal(bad.status,403);assert.equal(calls,0);
 const good=await worker.fetch(new Request(url,{headers:{Origin:origin}}));assert.equal(good.status,401);assert.equal(good.headers.get("Access-Control-Allow-Origin"),origin);assert.equal(calls,1);
});
