import {authenticate} from "./auth.mjs";
export function createAuthenticatedResearchGateway(researchWorker,authClient){
 return {
 async fetch(request,env){
 const path=new URL(request.url).pathname;
 if(path==="/api/health")return researchWorker.fetch(request,env);
 const identity=await authenticate(request,authClient);
 if(!identity)return Response.json({error:{code:"UNAUTHORIZED",message:"Authentication required."}},{status:401,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
 return researchWorker.fetch(request,env);
 }
 };
}
