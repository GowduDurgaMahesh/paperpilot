// No default model or live binding. Configuration must be reviewed before activation.
export function createWorkersAiTransport({binding,model,approvedModel,freePlanVerified=false,privacyVerified=false,buildRequest,readResponse}={}){
 return async ({context,signal})=>{
 if(freePlanVerified!==true||privacyVerified!==true||typeof model!=="string"||!model||model!==approvedModel||typeof binding?.run!=="function"||typeof buildRequest!=="function"||typeof readResponse!=="function")throw new Error("AI_PROVIDER_NOT_CONFIGURED");
 if(signal?.aborted)throw new Error("AI_PROVIDER_UNAVAILABLE");
 if(typeof context!=="string"||!context.trim()||context.length>24000)throw new Error("INVALID_INTERVIEW_CONTEXT");
 const request=buildRequest(context);
 const result=await binding.run(model,request);
 if(signal?.aborted)throw new Error("AI_PROVIDER_UNAVAILABLE");
 const output=readResponse(result);
 if(typeof output!=="string"||output.length>8192)throw new Error("INVALID_PROVIDER_RESPONSE");
 return output;
 };
}
