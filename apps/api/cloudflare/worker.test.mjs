import test from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.mjs";
const req = (path, method = "GET") => new Request("https://example.test"+path,{method});
test("health uses read-only query", async () => {
  const env = {DB:{prepare(sql){assert.equal(sql,"SELECT 1 AS ok");return {first:async()=>({ok:1})};}}};
  const res = await worker.fetch(req("/api/health"),env);
  assert.equal(res.status,200);
  assert.equal((await res.json()).database,"reachable");
  assert.equal(res.headers.get("cache-control"),"no-store");
});
test("missing binding fails closed", async()=>assert.equal((await worker.fetch(req("/api/health"),{})).status,503));
test("database errors are redacted", async()=>{
  const res=await worker.fetch(req("/api/health"),{DB:{prepare(){throw new Error("secret");}}});
  assert.equal(res.status,503);assert.ok(!(await res.text()).includes("secret"));
});
test("unknown routes and write methods rejected",async()=>{
  assert.equal((await worker.fetch(req("/api/projects"),{})).status,404);
  assert.equal((await worker.fetch(req("/api/health","POST"),{})).status,405);
});
