import {authenticate} from "./auth.mjs";
// Migration boundary only: no hosted provider or persistent sessions.
export function createInterviewGateway(authClient){
 const reply=(code,status,message)=>Response.json({error:{code,message}},{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
 return {async fetch(request){
  if(!await authenticate(request,authClient))return reply("UNAUTHORIZED",401,"Authentication required.");
  const path=new URL(request.url).pathname;
  if(path==="/api/interviews/start"){
   if(request.method!=="POST")return reply("METHOD_NOT_ALLOWED",405,"Use POST.");
   if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get("Content-Type")??""))return reply("INVALID_INTERVIEW_REQUEST",400,"Provide JSON.");
   const reader=request.body?.getReader();if(!reader)return reply("INVALID_INTERVIEW_REQUEST",400,"Provide manuscript text.");
   let size=0;const chunks=[];let data;
   try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>3145728){void reader.cancel().catch(()=>{});return reply("INVALID_INTERVIEW_REQUEST",413,"Request too large.");}chunks.push(value);}data=JSON.parse(await new Blob(chunks).text());}catch{return reply("INVALID_INTERVIEW_REQUEST",400,"Invalid request.");}
   if(!data||typeof data.filename!=="string"||!data.filename.trim()||typeof data.documentText!=="string"||!data.documentText.trim()||data.documentText.length>2000000)return reply("INVALID_INTERVIEW_REQUEST",400,"Provide filename and manuscript text.");
   if(data.consent!==true)return reply("HOSTED_AI_CONSENT_REQUIRED",403,"Explicit hosted AI consent required.");
   return reply("AI_PROVIDER_NOT_CONFIGURED",503,"No AI provider configured.");
  }
  if(/^\/api\/interviews\/[^/]+(?:\/answers)?$/.test(path))return reply("INTERVIEW_SESSION_NOT_FOUND",404,"Session not found.");
  return reply("NOT_FOUND",404,"Route not found.");
 }};
}
