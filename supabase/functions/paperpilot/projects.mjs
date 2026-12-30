const reply=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
async function parse(request){
 if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type")??""))return {error:415};
 const reader=request.body?.getReader();if(!reader)return {error:400};
 let size=0,raw="";const decoder=new TextDecoder();
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>3145728){await reader.cancel();return {error:413};}raw+=decoder.decode(value,{stream:true});}
 const body=JSON.parse(raw+decoder.decode());return body&&typeof body==="object"&&!Array.isArray(body)?{body}:{error:400};
 }catch{return {error:400};}
}
function fields(input){
 if(typeof input?.title!=="string"||!input.title.trim()||input.title.trim().length>300||typeof input.abstract!=="string"||input.abstract.length>200000||!(input.full_text===null||typeof input.full_text==="string"&&input.full_text.length<=2000000)||!["draft","submitted"].includes(input.status))throw new TypeError("Invalid project fields");
 return [input.title.trim(),input.abstract,input.full_text,input.status];
}
export async function projects(request,path,base,headers,user){
 const collection=path==="/api/projects";
 const id=path.slice("/api/projects/".length);
 if(!collection&&!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id))return reply({error:"INVALID_ID"},400);
 const url=new URL(base+"/rest/v1/projects");
 const method=request.method;
 if(method!=="POST")url.searchParams.set("user_id","eq."+user);
 if(!collection)url.searchParams.set("id","eq."+id);
 let body;
 if(method==="GET"){
   url.searchParams.set("select","id,title,abstract,status,created_at,updated_at"+(collection?"":",full_text"));
   if(collection){
     url.searchParams.set("order","updated_at.desc,id.asc");
     url.searchParams.set("limit","100");
   }
 }else if(method===(collection?"POST":"PUT")){
   const parsed=await parse(request);
   if(parsed.error)return reply({error:"INVALID_BODY"},parsed.error);
   try{
     const [title,abstract,full_text,status]=fields(parsed.body);
     body=JSON.stringify({title,abstract,full_text,status,...(collection?{user_id:user}:{})});
   }catch{return reply({error:"INVALID_PROJECT"},400);}
 }else if(collection||method!=="DELETE")return reply({error:"METHOD_NOT_ALLOWED"},405);
 if(method!=="GET")url.searchParams.set("select","id");
 const res=await fetch(url,{method:method==="PUT"?"PATCH":method,headers:{...headers,
   "Content-Type":"application/json",Prefer:"return=representation"},body,redirect:"error",signal:AbortSignal.timeout(12000)});
 if(!res.ok)return reply({error:"UNAVAILABLE"},503);
 const rows=await res.json();
 if(collection&&method==="GET")return reply({projects:rows});
 if(!rows.length)return reply({error:"NOT_FOUND"},404);
 if(collection)return reply({id:rows[0].id},201);
 return reply(method==="GET"?{project:rows[0]}:method==="PUT"?{updated:true}:{deleted:true});
}
