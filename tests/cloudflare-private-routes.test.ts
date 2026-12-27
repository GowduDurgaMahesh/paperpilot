import {describe,it,expect,vi} from "vitest";
import {privateRoute} from "../cloudflare/src/private-routes";
import type {SessionDatabase} from "../cloudflare/src/session";
describe("private route authorization",()=>{
 it("does not query database without bearer credential",async()=>{
 const prepare=vi.fn();const db={prepare} as unknown as SessionDatabase;
 expect((await privateRoute(new Request("https://example.invalid/api/projects"),db)).status).toBe(401);
 expect(prepare).not.toHaveBeenCalled();
 });
 it("rejects unknown session before project access",async()=>{
 const first=vi.fn(async()=>null);const prepare=vi.fn(()=>({bind:()=>({first})}));
 const db={prepare} as unknown as SessionDatabase;
 const request=new Request("https://example.invalid/api/projects",{headers:{Authorization:"Bearer "+"a".repeat(64)}});
 expect((await privateRoute(request,db)).status).toBe(401);
 expect(prepare).toHaveBeenCalledTimes(1);
 });
});
