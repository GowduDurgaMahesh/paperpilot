import {authenticate} from "./auth.mjs";
import {getOwnedProject} from "./projects.mjs";
import {listProjects,createProject,updateProject,deleteProject} from "./project-management.mjs";
const reply=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
async function parse(request){
 if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type")??""))return {error:415};
 const reader=request.body?.getReader();if(!reader)return {error:400};
 let size=0,raw="";const decoder=new TextDecoder();
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>3145728){await reader.cancel();return {error:413};}raw+=decoder.decode(value,{stream:true});}
 const body=JSON.parse(raw+decoder.decode());return body&&typeof body==="object"&&!Array.isArray(body)?{body}:{error:400};
 }catch{return {error:400};}
}
export async function projectApi(request,db,authClient){
 const identity=await authenticate(request,authClient);
 if(!identity)return reply({error:"UNAUTHORIZED"},401);
 const path=new URL(request.url).pathname;
 const collection=path==="/api/projects";
 const match=/^\/api\/projects\/([^/]+)$/.exec(path);
 if(!collection&&!match)return reply({error:"NOT_FOUND"},404);
 let id;
 if(match){try{id=decodeURIComponent(match[1]);}catch{return reply({error:"INVALID_ID"},400);}if(!id.trim()||id.length>256)return reply({error:"INVALID_ID"},400);}
 try{
 if(request.method==="GET"){if(collection)return reply({projects:await listProjects(db,identity)});const project=await getOwnedProject(db,identity,id);return project?reply({project}):reply({error:"NOT_FOUND"},404);}
 if(!collection&&request.method==="DELETE")return await deleteProject(db,identity,id)?reply({deleted:true}):reply({error:"NOT_FOUND"},404);
 if((collection&&request.method==="POST")||(!collection&&request.method==="PUT")){
 const parsed=await parse(request);if(parsed.error)return reply({error:"INVALID_BODY"},parsed.error);
 if(collection)return reply({id:await createProject(db,identity,parsed.body)},201);
 return await updateProject(db,identity,id,parsed.body)?reply({updated:true}):reply({error:"NOT_FOUND"},404);
 }
 return reply({error:"METHOD_NOT_ALLOWED"},405);
 }catch(error){return error instanceof TypeError?reply({error:"INVALID_PROJECT"},400):reply({error:"UNAVAILABLE"},503);}
}
