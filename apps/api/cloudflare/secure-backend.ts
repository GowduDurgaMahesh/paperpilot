import {createSecureResearchWorker} from "./secure-research-worker.ts";
import {createDocumentGateway} from "./document-gateway.mjs";
import {extractDocument} from "./document-extract.ts";
import {createTrustedAuthClient} from "./supabase-auth-client.mjs";
export function createSecureBackend(authClient){
 const research=createSecureResearchWorker(authClient);
 const documents=createDocumentGateway(extractDocument,authClient);
 return {fetch(request,env){
  return new URL(request.url).pathname==="/api/documents/extract"?documents.fetch(request):research.fetch(request,env);
 }};
}
export default {fetch(request,env){return createSecureBackend(createTrustedAuthClient(env)).fetch(request,env);}};
