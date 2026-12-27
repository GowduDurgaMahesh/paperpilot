type Database = { prepare(sql: string): { first<T>(): Promise<T | null> } };
export interface Env { DB?: Database; FRONTEND_ORIGIN?: string }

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
    headers.set("Access-Control-Allow-Methods","GET, OPTIONS");
    headers.set("Access-Control-Allow-Headers","Authorization, Content-Type");
    return new Response(null,{status:204,headers});
  }
  if (path === "/api/health") {
    if (request.method !== "GET") return reply(405,{error:"METHOD_NOT_ALLOWED"});
    return reply(200,{status:"ok",service:"paperpilot-worker",privateRoutesEnabled:false});
  }
  if (path.startsWith("/api/")) return reply(401,{error:"AUTHENTICATION_REQUIRED"});
  return reply(404,{error:"NOT_FOUND"});
}
export default {fetch: handleRequest};
