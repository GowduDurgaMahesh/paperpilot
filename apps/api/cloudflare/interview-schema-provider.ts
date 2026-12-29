import {interviewQuestionSchema,hostedAiConsentSchema} from "@paperpilot/shared";
import {createInterviewProvider} from "./interview-provider.mjs";
type Transport = (input:{context:string;signal:AbortSignal})=>Promise<string>;
export function createSchemaProvider(options:{transport:Transport;approvedFreeConfiguration?:boolean;provider:string;policyVersion:string;now?:()=>number;reserveQuota?:()=>Promise<boolean>}){
 const adapter=createInterviewProvider({transport:options.transport,approvedFreeConfiguration:options.approvedFreeConfiguration===true,validateQuestion:(value:unknown)=>interviewQuestionSchema.strict().parse(value)});
 return {async generate(input:{consent:unknown;context:string;allowCompletion?:boolean}){
 const consent=hostedAiConsentSchema.safeParse(input.consent);
 if(!consent.success||consent.data.provider!==options.provider||consent.data.policyVersion!==options.policyVersion)throw new Error("AI_CONSENT_REQUIRED");
 const age=(options.now??Date.now)()-Date.parse(consent.data.consentedAt);
 if(!Number.isFinite(age)||age< -60000||age>1800000)throw new Error("AI_CONSENT_REQUIRED");
 if(options.approvedFreeConfiguration!==true||typeof options.reserveQuota!=="function")throw new Error("AI_PROVIDER_NOT_CONFIGURED");
 if(!await options.reserveQuota())throw new Error("AI_QUOTA_EXHAUSTED");
 return adapter.generate({consent:true,context:input.context,allowCompletion:input.allowCompletion===true});
 }};
}
