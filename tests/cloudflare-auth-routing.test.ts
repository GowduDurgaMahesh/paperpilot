import {describe,it,expect} from "vitest";
import {handleRequest} from "../cloudflare/src/worker";
const origin="https://gowdudurgamahesh.github.io";
const env={FRONTEND_ORIGIN:origin};
const request=(path:string,method="POST",source=origin)=>new Request("https://example.invalid"+path,{method,headers:{Origin:source}});
describe("authentication routing",()=>{
 it("keeps auth disabled without configuration",async()=>{
  const res=await handleRequest(request("/api/auth/login"),env);
  expect(res.status).toBe(503);
  expect(res.headers.get("Access-Control-Allow-Origin")).toBe(origin);
 });
 it("rejects other origins",async()=>expect((await handleRequest(request("/api/auth/nonce","POST","https://evil.invalid"),env)).status).toBe(403));
 it("requires database and client ID even when enabled",async()=>expect((await handleRequest(request("/api/auth/nonce"),{...env,AUTH_ENABLED:"true"})).status).toBe(503));
 it("keeps private projects locked",async()=>expect((await handleRequest(request("/api/projects","GET"),{...env,AUTH_ENABLED:"true"})).status).toBe(401));
});
