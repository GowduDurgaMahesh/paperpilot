import {describe,it,expect,vi} from "vitest";
import {GoogleKeys} from "../cloudflare/src/google-keys";
const key=(kid:string)=>({kty:"RSA",kid,n:"fictional",e:"AQAB",alg:"RS256"});
const response=(kid:string)=>new Response(JSON.stringify({keys:[key(kid)]}),{headers:{"Cache-Control":"public, max-age=60"}});
describe("Google signing key retrieval",()=>{
 it("uses fixed HTTPS endpoint and caches concurrent requests",async()=>{
  const request=vi.fn(async()=>response("one"));
  const cache=new GoogleKeys(request,()=>0);
  await Promise.all([cache.get(),cache.get()]);
  await cache.get();
  expect(request).toHaveBeenCalledTimes(1);
  expect(request).toHaveBeenCalledWith("https://www.googleapis.com/oauth2/v3/certs",expect.objectContaining({redirect:"error"}));
 });
 it("refreshes rotated keys after expiration",async()=>{
  let now=0;
  const request=vi.fn().mockResolvedValueOnce(response("one")).mockResolvedValueOnce(response("two"));
  const cache=new GoogleKeys(request,()=>now);
  expect((await cache.get())[0].kid).toBe("one");
  now=61000;
  expect((await cache.get())[0].kid).toBe("two");
 });
 it("fails closed on expired cache and upstream failure",async()=>{
  let now=0;
  const request=vi.fn().mockResolvedValueOnce(response("one")).mockResolvedValueOnce(new Response("",{status:503}));
  const cache=new GoogleKeys(request,()=>now);
  await cache.get();now=61000;
  await expect(cache.get()).rejects.toThrow();
 });
 it("rejects duplicate keys and oversized responses",async()=>{
  for(const body of [JSON.stringify({keys:[key("one"),key("one")]}),"x".repeat(65537)]){
   const cache=new GoogleKeys(vi.fn(async()=>new Response(body)));
   await expect(cache.get()).rejects.toThrow();
  }
 });
});
