// Local test fixture only. Never deploy.
import {createInterviewWorkflowApi} from "./interview-workflow-api.mjs";
import {createValidatedInterviewWorkflow} from "./interview-validated-workflow.ts";
import {createRevisionGuard} from "./interview-revision-guard.mjs";
import {createContinuation} from "./interview-continuation.mjs";
import {createStateIntegrity} from "./interview-state-integrity.mjs";
import {createSchemaProvider} from "./interview-schema-provider.ts";
import {createConsentProof} from "./interview-consent-proof.mjs";
import {createInterviewBudget} from "./interview-budget.mjs";
import {createInterviewRateLimit} from "./interview-rate-limit.mjs";
const consentProof=createConsentProof(new Uint8Array(32).fill(31),{provider:"fixture",policyVersion:"1"});
const continuation=createContinuation(new Uint8Array(32).fill(17));
const integrity=createStateIntegrity(new Uint8Array(32).fill(29));
const auth={auth:{async getUser(token:string){return ["fixture-a","fixture-b"].includes(token)?{data:{user:{id:token,is_anonymous:false}}}:{error:true};}}};
export default {async fetch(request:Request,env:{DB:any}){
 const provider=createSchemaProvider({provider:"fixture",policyVersion:"1",approvedFreeConfiguration:true,reserveQuota:()=>createInterviewBudget(env.DB,{dailyLimit:20}).reserve(1),transport:async({context})=>JSON.parse(context).history.length?"null":JSON.stringify({id:"q1",text:"Why this method?",purpose:"Methodology"})});
 const workflow=createValidatedInterviewWorkflow({guard:createRevisionGuard(env.DB),continuation:await continuation,integrity:await integrity,provider});
 return createInterviewWorkflowApi(auth,workflow,{consentProof,rateLimit:identity=>createInterviewRateLimit(env.DB,{limit:20}).reserve(identity)}).fetch(request);
}};
