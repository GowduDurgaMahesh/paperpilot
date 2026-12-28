import researchWorker from "./research-worker.ts";
import {createAuthenticatedResearchGateway} from "./authenticated-research.mjs";
// Dependency injection for trusted server-side identity verification.
// No production provider or test credentials are configured here.
export function createSecureResearchWorker(authClient){
 return createAuthenticatedResearchGateway(researchWorker,authClient);
}
import {createTrustedAuthClient} from "./supabase-auth-client.mjs";
export default {fetch(request,env){return createSecureResearchWorker(createTrustedAuthClient(env)).fetch(request,env);}};
