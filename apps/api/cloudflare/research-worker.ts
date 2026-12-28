import smoke from "./worker.mjs";
import {analyzeResearchQuality} from "../src/research-quality.ts";
import {analyzeResearchGaps} from "../src/research-gap-analysis.ts";
import {auditDocumentStructure} from "../src/structure-audit.ts";
import {analyzeCitationConsistency} from "../src/citation-consistency.ts";
import {validateCitationStyle} from "../src/citation-style-validation.ts";
import {searchAcademicSources} from "../src/academic-sources.ts";
// Local-only adapter. Do not deploy until authentication and parity checks pass.
const routes = {
 "/api/research-quality/analyze": ["documentText",2000000,"report",analyzeResearchQuality],
 "/api/research-gaps/analyze": ["documentText",2000000,"report",analyzeResearchGaps],
 "/api/documents/audit-structure": ["documentText",2000000,"audit",auditDocumentStructure],
 "/api/citation-consistency/analyze": ["manuscriptText",200000,"result",analyzeCitationConsistency],
 "/api/citation-style-validation/analyze": ["manuscriptText",200000,"result",validateCitationStyle],
};
export default {
 async fetch(request,env){
 const path=new URL(request.url).pathname;
 const academic=path==="/api/academic-sources/search";
 const route=Object.hasOwn(routes,path)?routes[path]:null;
 if(!route&&!academic)return smoke.fetch(request,env);
 const reply=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
 if(request.method!=="POST")return reply({error:{code:"METHOD_NOT_ALLOWED"}},405);
 if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type")??""))return reply({error:{code:"UNSUPPORTED_MEDIA_TYPE"}},415);
 let body;
 try{
 const reader=request.body?.getReader();
 if(!reader)throw Error();
 let size=0;const decoder=new TextDecoder();let raw="";
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>3145728){await reader.cancel();return reply({error:{code:"BODY_TOO_LARGE"}},413);}raw+=decoder.decode(value,{stream:true});}
 body=JSON.parse(raw+decoder.decode());
 if(!body||typeof body!=="object"||Array.isArray(body))throw Error();
 }catch{return reply({error:{code:"INVALID_REQUEST"}},400);}
 const privacy={persisted:false,storage:"memory_only",externalServicesUsed:false};
 if(academic){
 if(typeof body.query!=="string"||!body.query.trim()||body.query.trim().length>300||(body.limit!==undefined&&(!Number.isInteger(body.limit)||body.limit<1||body.limit>20)))return reply({error:{code:"INVALID_ACADEMIC_SEARCH_REQUEST"}},400);
 try{return reply({result:await searchAcademicSources(body.query,body.limit),privacy:{...privacy,externalServicesUsed:true,externalProvider:"Crossref"}});}catch{return reply({error:{code:"ACADEMIC_SEARCH_UNAVAILABLE"}},502);}
 }
 const [field,max,key,analyze]=route;
 const value=body[field];
 if(typeof value!=="string"||!value.trim()||value.trim().length>max||(path.includes("citation-style")&&body.selectedStyle!==undefined&&body.selectedStyle!=="numbered"))return reply({error:{code:"INVALID_REQUEST"}},400);
 try{return reply({[key]:analyze(value.trim()),privacy});}catch{return reply({error:{code:"ANALYSIS_FAILED"}},500);}
 }
};
