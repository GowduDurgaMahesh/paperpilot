import { authenticate } from "./auth.mjs";
import { getOwnedProject } from "./projects.mjs";
// Dependency-injected test route; not mounted on production Worker.
export async function protectedProject(request, db, authClient) {
 const reply=(body,status)=>Response.json(body,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
 const match=/^\/api\/projects\/([^/]+)$/.exec(new URL(request.url).pathname);
 if(!match)return reply({error:"NOT_FOUND"},404);
 if(request.method!=="GET")return reply({error:"METHOD_NOT_ALLOWED"},405);
 const identity=await authenticate(request,authClient);
 if(!identity)return reply({error:"UNAUTHORIZED"},401);
 let id;
 try{id=decodeURIComponent(match[1]);}catch{return reply({error:"INVALID_ID"},400);}
 if(!id.trim()||id.length>256)return reply({error:"INVALID_ID"},400);
 try{
 const project=await getOwnedProject(db,identity,id);
 return project?reply({project},200):reply({error:"NOT_FOUND"},404);
 }catch{return reply({error:"UNAVAILABLE"},503);}
}
