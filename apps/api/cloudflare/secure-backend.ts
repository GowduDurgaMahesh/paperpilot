import {createSecureResearchWorker} from "./secure-research-worker.ts";
import {createDocumentGateway} from "./document-gateway.mjs";
import {createInterviewGateway} from "./interview-gateway.mjs";
import {extractDocument} from "./document-extract.ts";
import {createTrustedAuthClient} from "./supabase-auth-client.mjs";
export function createSecureBackend(authClient){
 const research=createSecureResearchWorker(authClient);
 const documents=createDocumentGateway(extractDocument,authClient);
 const interviews=createInterviewGateway(authClient);
 return {fetch(request,env){
  const path=new URL(request.url).pathname;
  if(path==="/api/interviews"||path.startsWith("/api/interviews/"))return interviews.fetch(request);
  return path==="/api/documents/extract"?documents.fetch(request):research.fetch(request,env);
 }};
}
export default {fetch(request,env){return createSecureBackend(createTrustedAuthClient(env)).fetch(request,env);}};
