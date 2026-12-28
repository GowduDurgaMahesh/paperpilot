// Local test only. Never deploy synthetic identity provider.
import probe from "./document-compat.local.ts";
import {createDocumentGateway} from "./document-gateway.mjs";
const auth={auth:{async getUser(token){return token==="fixture-document-user"?{data:{user:{id:"fixture",is_anonymous:false}}}:{error:true};}}};
const gateway=createDocumentGateway(async request=>{
 const mime=request.headers.get("Content-Type");
 const format=mime==="application/pdf"?"pdf":mime==="application/vnd.openxmlformats-officedocument.wordprocessingml.document"?"docx":null;
 const reply=(body,status)=>Response.json(body,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
 if(!format)return reply({error:{code:"UNSUPPORTED_FILE"}},415);
 const url=new URL(request.url);url.pathname="/"+format;
 const result=await probe.fetch(new Request(url,request));
 if(!result.ok)return reply({error:{code:result.status===413?"TEXT_OR_FILE_TOO_LARGE":"EXTRACTION_FAILED"}},result.status);
 return reply(await result.json(),200);
},auth);
export default gateway;
