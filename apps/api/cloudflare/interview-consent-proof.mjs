import {createStateIntegrity} from "./interview-state-integrity.mjs";
export function createConsentProof(secret,{provider,policyVersion,now=Date.now}){
 const integrity=createStateIntegrity(secret);
 const purpose="consent:"+provider+":"+policyVersion;
 return {async issue(identity,accepted){
 if(accepted!==true)throw Error("AI_CONSENT_REQUIRED");
 const consent={accepted:true,provider,policyVersion,consentedAt:new Date(now()).toISOString()};
 return {...consent,proof:await (await integrity).sign(identity,purpose,0,JSON.stringify(consent))};
 },async verify(identity,receipt){
 if(!receipt||receipt.accepted!==true||receipt.provider!==provider||receipt.policyVersion!==policyVersion)return false;
 const {accepted,consentedAt,proof}=receipt;const age=now()-Date.parse(consentedAt);
 if(!Number.isFinite(age)||age<0||age>1800000)return false;
 return (await integrity).verify(identity,purpose,0,JSON.stringify({accepted,provider,policyVersion,consentedAt}),proof);
 }};
}
