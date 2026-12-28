import {privateRoute} from "./private-routes";
import {cleanupExpiredAuth,allowAuthAttempt} from "./auth-limits";
import {handleAuth} from "./auth-routes";
import type {SessionDatabase} from "./session";
export interface Env { DB?: SessionDatabase; FRONTEND_ORIGIN?: string; GOOGLE_CLIENT_ID?: string; AUTH_ENABLED?: string; AUTH_RATE_SECRET?: string; PRIVATE_ENABLED?: string }

export async function handleRequest(request: Request, env: Env): Promise<Response> {
  const origin = request.headers.get("Origin");
  const allowed = env.FRONTEND_ORIGIN === "https://gowdudurgamahesh.github.io" && origin === env.FRONTEND_ORIGIN;
  const headers = new Headers({"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Vary":"Origin"});
  if (allowed) headers.set("Access-Control-Allow-Origin", origin!);
  const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), {status, headers});
  if (origin && !allowed) return reply(403,{error:"ORIGIN_NOT_ALLOWED"});
  const path = new URL(request.url).pathname;
  if (request.method === "OPTIONS") {
    if (!allowed) return reply(403,{error:"ORIGIN_NOT_ALLOWED"});
    headers.set("Access-Control-Allow-Methods",env.AUTH_ENABLED === "true" ? "GET, POST, DELETE, OPTIONS" : "GET, OPTIONS");
    headers.set("Access-Control-Allow-Headers","Authorization, Content-Type");
    return new Response(null,{status:204,headers});
  }
  if (path === "/api/health") {
    if (request.method !== "GET") return reply(405,{error:"METHOD_NOT_ALLOWED"});
    return reply(200,{status:"ok",service:"paperpilot-worker",privateRoutesEnabled:false});
  }
  if (["/api/auth/nonce","/api/auth/login","/api/auth/session","/api/auth/logout"].includes(path)) {
    if (!allowed) return reply(403,{error:"ORIGIN_NOT_ALLOWED"});
    if (env.AUTH_ENABLED !== "true" || !env.DB || !env.GOOGLE_CLIENT_ID) return reply(503,{error:"AUTH_NOT_CONFIGURED"});
    if (request.method==="POST" && (path==="/api/auth/nonce" || path==="/api/auth/login")) {
      if (!env.AUTH_RATE_SECRET || env.AUTH_RATE_SECRET.length<32) return reply(503,{error:"AUTH_NOT_CONFIGURED"});
      try {
        if (!await allowAuthAttempt(env.DB,request.headers.get("CF-Connecting-IP")||"",path.endsWith("/login")?"login":"nonce",env.AUTH_RATE_SECRET,Math.floor(Date.now()/1000))) {
          headers.set("Retry-After","300");
          return reply(429,{error:"TOO_MANY_REQUESTS"});
        }
      } catch {return reply(503,{error:"AUTH_TEMPORARILY_UNAVAILABLE"});}
    }
    const response=await handleAuth(request,{DB:env.DB,GOOGLE_CLIENT_ID:env.GOOGLE_CLIENT_ID});
    const merged=new Headers(response.headers);
    headers.forEach((value,key)=>merged.set(key,value));
    return new Response(response.body,{status:response.status,headers:merged});
  }
  if (path==="/api/shared-projects" || path==="/api/profile" || path==="/api/professor/request" || path==="/api/professor/status" || path==="/api/projects" || path.startsWith("/api/projects/")) {
    if(env.PRIVATE_ENABLED==="true" && env.AUTH_ENABLED==="true" && env.DB && env.GOOGLE_CLIENT_ID && env.AUTH_RATE_SECRET && env.AUTH_RATE_SECRET.length>=32){
      if(!allowed)return reply(403,{error:"ORIGIN_NOT_ALLOWED"});
      const response=await privateRoute(request,env.DB);
      const merged=new Headers(response.headers);
      headers.forEach((value,key)=>merged.set(key,value));
      return new Response(response.body,{status:response.status,headers:merged});
    }
  }
  if (path.startsWith("/api/")) return reply(401,{error:"AUTHENTICATION_REQUIRED"});
  return reply(404,{error:"NOT_FOUND"});
}
export default {fetch: handleRequest, async scheduled(_event:unknown,env:Env){if(env.DB && env.AUTH_ENABLED==="true")await cleanupExpiredAuth(env.DB,Math.floor(Date.now()/1000));}};
