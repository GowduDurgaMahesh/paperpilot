import {projectApi} from "./project-api.mjs";
import researchWorker from "./research-worker.ts";
import {createAuthenticatedResearchGateway} from "./authenticated-research.mjs";
// Dependency injection for trusted server-side identity verification.
// No production provider or test credentials are configured here.
export function createSecureResearchWorker(authClient){
 const gateway=createAuthenticatedResearchGateway(researchWorker,authClient);
 return {fetch(request,env){const path=new URL(request.url).pathname;return path==="/api/projects"||path.startsWith("/api/projects/")?projectApi(request,env.DB,authClient):gateway.fetch(request,env);}};
}
import {createTrustedAuthClient} from "./supabase-auth-client.mjs";
export default {fetch(request,env){return createSecureResearchWorker(createTrustedAuthClient(env)).fetch(request,env);}};
