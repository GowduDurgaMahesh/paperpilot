import {describe,it,expect} from "vitest";
import {handleRequest} from "../cloudflare/src/worker";
const origin="https://gowdudurgamahesh.github.io";
const env={FRONTEND_ORIGIN:origin};
const req=(path:string,init?:RequestInit)=>new Request("https://example.invalid"+path,init);
describe("Workers foundation",()=>{
 it("returns public health without database access",async()=>{
  const response=await handleRequest(req("/api/health"),env);
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({privateRoutesEnabled:false});
  expect(response.headers.get("Cache-Control")).toBe("no-store");
 });
 it("rejects private routes even with fabricated credentials",async()=>{
  expect((await handleRequest(req("/api/projects",{headers:{Authorization:"Bearer fake"}}),env)).status).toBe(401);
 });
 it("allows only configured GitHub origin",async()=>{
  const response=await handleRequest(req("/api/health",{headers:{Origin:origin}}),env);
  expect(response.headers.get("Access-Control-Allow-Origin")).toBe(origin);
  expect((await handleRequest(req("/api/health",{headers:{Origin:"https://evil.invalid"}}),env)).status).toBe(403);
 });
 it("handles preflight and rejects health mutations",async()=>{
  expect((await handleRequest(req("/api/health",{method:"OPTIONS",headers:{Origin:origin}}),env)).status).toBe(204);
  expect((await handleRequest(req("/api/health",{method:"POST"}),env)).status).toBe(405);
 });
});
