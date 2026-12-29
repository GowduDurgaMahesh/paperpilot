import {interviewQuestionSchema,hostedAiConsentSchema} from "@paperpilot/shared";
import {createInterviewProvider} from "./interview-provider.mjs";
type Transport = (input:{context:string;signal:AbortSignal})=>Promise<string>;
export function createSchemaProvider(options:{transport:Transport;approvedFreeConfiguration?:boolean;provider:string;policyVersion:string}){
 const adapter=createInterviewProvider({transport:options.transport,approvedFreeConfiguration:options.approvedFreeConfiguration===true,validateQuestion:(value:unknown)=>interviewQuestionSchema.strict().parse(value)});
 return {async generate(input:{consent:unknown;context:string;allowCompletion?:boolean}){
 const consent=hostedAiConsentSchema.safeParse(input.consent);
 if(!consent.success||consent.data.provider!==options.provider||consent.data.policyVersion!==options.policyVersion)throw new Error("AI_CONSENT_REQUIRED");
 return adapter.generate({consent:true,context:input.context,allowCompletion:input.allowCompletion===true});
 }};
}
