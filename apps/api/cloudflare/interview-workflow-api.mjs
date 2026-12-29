import {authenticate} from "./auth.mjs";
// Candidate only: not mounted in production.
export function createInterviewWorkflowApi(authClient,workflow,{consentProof,rateLimit}={}){
 const reply=(body,status)=>Response.json(body,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
 const error=(code,status)=>reply({error:{code,message:"Interview request could not be completed."}},status);
 return {async fetch(request){
 const identity=await authenticate(request,authClient);if(!identity)return error("UNAUTHORIZED",401);
 const path=new URL(request.url).pathname;
 if(!["/api/interviews/start","/api/interviews/advance","/api/interviews/delete","/api/interviews/consent"].includes(path))return error("NOT_FOUND",404);
 if(request.method!=="POST")return error("METHOD_NOT_ALLOWED",405);
 if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get("Content-Type")??""))return error("INVALID_INTERVIEW_REQUEST",415);
 let data;try{const reader=request.body?.getReader();if(!reader)return error("INVALID_INTERVIEW_REQUEST",400);let size=0;const chunks=[];while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>4194304){void reader.cancel().catch(()=>{});return error("INVALID_INTERVIEW_REQUEST",413);}chunks.push(value);}data=JSON.parse(await new Blob(chunks).text());if(!data||typeof data!=="object"||Array.isArray(data))return error("INVALID_INTERVIEW_REQUEST",400);}catch{return error("INVALID_INTERVIEW_REQUEST",400);}
 try{
 if(!consentProof||typeof rateLimit!=="function")return error("AI_PROVIDER_NOT_CONFIGURED",503);
 if(!path.endsWith("/delete")&&!await rateLimit(identity))return error("INTERVIEW_RATE_LIMIT",429);
 if(path.endsWith("/consent")){if(!consentProof)return error("AI_PROVIDER_NOT_CONFIGURED",503);return reply(await consentProof.issue(identity,data.accepted),200);}
 if(!path.endsWith("/delete")&&consentProof&&!await consentProof.verify(identity,data.consent))return error("AI_CONSENT_REQUIRED",403);
 if(path.endsWith("/delete"))return await workflow.delete(identity,data.token)?new Response(null,{status:204,headers:{"Cache-Control":"no-store"}}):error("INTERVIEW_SESSION_NOT_FOUND",404);
 if(path.endsWith("/start"))return reply(await workflow.start(identity,data),201);
 const result=await workflow.advance(identity,data);return result.status==="ok"?reply(result,200):error(result.status==="conflict"?"INTERVIEW_CONFLICT":"INVALID_INTERVIEW_STATE",result.status==="conflict"?409:400);
 }catch(e){const codes={INTERVIEW_CAPACITY_REACHED:503,AI_QUOTA_EXHAUSTED:429,AI_CONSENT_REQUIRED:403,INVALID_INTERVIEW_STATE:400,INVALID_INTERVIEW_CONTEXT:400,AI_PROVIDER_NOT_CONFIGURED:503,INTERVIEW_PROVIDER_TIMEOUT:504,INVALID_PROVIDER_RESPONSE:502};const code=Object.hasOwn(codes,e?.message)?e.message:"INTERVIEW_UNAVAILABLE";return error(code,codes[code]??503);}
 }};
}
