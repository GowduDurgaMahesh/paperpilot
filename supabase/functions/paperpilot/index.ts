import { projects } from "./projects.mjs";
import { research } from "./research.ts";
import { extractDocument } from "./document-extract.ts";

const origin = "https://gowdudurgamahesh.github.io";
const cors = {
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  Vary: "Origin",
};
const fail = (error: string, status: number) => Response.json({error}, {status});

async function route(request: Request) {
  const source = request.headers.get("origin");
  if (source && source !== origin) return fail("FORBIDDEN",403);
  if (request.method === "OPTIONS") return new Response(null,{status:204});
  const path = new URL(request.url).pathname.replace(/^\/(?:functions\/v1\/)?paperpilot(?=\/)/,"");
  if (path === "/api/health" && request.method === "GET") return Response.json({ok:true});
  const authorization = request.headers.get("authorization");
  if (!authorization || !/^Bearer [^\s]+$/i.test(authorization)) return fail("UNAUTHORIZED",401);
  const base = Deno.env.get("SUPABASE_URL");
  const apikey = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}").default
    || Deno.env.get("SUPABASE_ANON_KEY");
  if (!base || !apikey) return fail("UNAVAILABLE",503);
  const headers = {authorization, apikey};
  // Verify the active user with Auth before reading any manuscript or project data.
  const auth = await fetch(base+"/auth/v1/user", {headers, redirect:"error", signal:AbortSignal.timeout(8000)});
  if (!auth.ok) return auth.status >= 500 ? fail("UNAVAILABLE",503) : fail("UNAUTHORIZED",401);
  const user = await auth.json();
  if (!user.id || user.role !== "authenticated" || user.is_anonymous !== false) return fail("UNAUTHORIZED",401);
  if (path === "/api/projects" || path.startsWith("/api/projects/")) {
    return projects(request,path,base,headers,user.id);
  }
  if (path === "/api/documents/extract") {
    return request.method === "POST" ? extractDocument(request) : fail("METHOD_NOT_ALLOWED",405);
  }
  if (path.startsWith("/api/interviews/")) return fail("AI_PROVIDER_NOT_CONFIGURED",503);
  return research(request,path);
}

export async function handle(request: Request) {
  const response = await route(request).catch(()=>fail("UNAVAILABLE",503));
  for (const [name,value] of Object.entries(cors)) response.headers.set(name,value);
  return response;
}
