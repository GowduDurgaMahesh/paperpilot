import {authenticate} from "./auth.mjs";
// Candidate gateway: extraction implementation injected, no production wiring.
export function createDocumentGateway(extract, authClient) {
 const reply=(body,status)=>Response.json(body,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
 return {async fetch(request){
  if(new URL(request.url).pathname!=="/api/documents/extract")return reply({error:{code:"NOT_FOUND"}},404);
  if(!await authenticate(request,authClient))return reply({error:{code:"UNAUTHORIZED"}},401);
  if(request.method!=="POST")return reply({error:{code:"METHOD_NOT_ALLOWED"}},405);
  try{return await extract(request);}catch{return reply({error:{code:"EXTRACTION_FAILED"}},500);}
 }};
}
