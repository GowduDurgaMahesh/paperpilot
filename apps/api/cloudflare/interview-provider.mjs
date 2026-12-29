// Injected transport and shared question validator; no live provider configured.
export function createInterviewProvider({transport,validateQuestion,approvedFreeConfiguration=false,timeoutMs=15000}={}){
 if(!Number.isInteger(timeoutMs)||timeoutMs<1||timeoutMs>15000)throw new TypeError("Invalid timeout");
 return {async generate({consent,context,allowCompletion=false}={}){
 if(consent!==true)throw new Error("AI_CONSENT_REQUIRED");
 if(approvedFreeConfiguration!==true||typeof transport!=="function"||typeof validateQuestion!=="function")throw new Error("AI_PROVIDER_NOT_CONFIGURED");
 if(typeof context!=="string"||!context.trim()||context.length>24000)throw new Error("INVALID_INTERVIEW_CONTEXT");
 const controller=new AbortController();let timer;
 try{
 const raw=await Promise.race([Promise.resolve().then(()=>transport({context,signal:controller.signal})),new Promise((_,reject)=>{timer=setTimeout(()=>{reject(new Error("INTERVIEW_PROVIDER_TIMEOUT"));controller.abort();},timeoutMs);})]);
 if(typeof raw!=="string"||raw.length>8192)throw new Error("INVALID_PROVIDER_RESPONSE");
 let parsed;try{parsed=JSON.parse(raw);}catch{throw new Error("INVALID_PROVIDER_RESPONSE");}
 if(parsed===null&&allowCompletion===true)return null;
 try{if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))throw Error();return validateQuestion(parsed);}catch{throw new Error("INVALID_PROVIDER_RESPONSE");}
 }catch(e){if(["INTERVIEW_PROVIDER_TIMEOUT","INVALID_PROVIDER_RESPONSE"].includes(e?.message))throw new Error(e.message);throw new Error("AI_PROVIDER_UNAVAILABLE");}finally{clearTimeout(timer);}
 }};
}
