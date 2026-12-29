import {buildInterviewContext} from "./interview-context.mjs";
// Internal workflow only. Provider must validate consent and question schema.
export function createInterviewWorkflow({guard,continuation,integrity,provider,validateState}){
 async function seal(identity,id,rev,value){
 const state=JSON.stringify(validateState(value));
 return {state,proof:await integrity.sign(identity,id,rev,state),token:await continuation.issue(identity,id,rev)};
 }
 return {
 async start(identity,{filename,documentText,consent}){
 const initial=validateState({filename,documentText,history:[],question:null});
 const id=await guard.create(identity);
 try{const question=await provider.generate({consent,context:buildInterviewContext(initial)});
 if(!question)throw Error("INVALID_PROVIDER_RESPONSE");
 return await seal(identity,id,0,{...initial,question});}catch(e){await guard.delete(identity,id);throw e;}
 },
 async advance(identity,{token,state,proof,answer,consent}){
 const meta=await continuation.verify(identity,token);
 if(!meta||!await integrity.verify(identity,meta.sessionId,meta.revision,state,proof))return {status:"invalid"};
 const previous=validateState(JSON.parse(state));
 if(!previous.question||previous.history.length!==meta.revision||typeof answer!=="string"||!answer.trim()||answer.length>5000)return {status:"invalid"};
 const {sessionId:id,revision:rev}=meta;
 const lease=await guard.claim(identity,id,rev);if(!lease)return {status:"conflict"};
 let committed=false;
 try{
 const history=[...previous.history,{question:previous.question,answer:answer.trim()}];
 const question=rev===99?null:await provider.generate({consent,context:buildInterviewContext({...previous,history}),allowCompletion:true});
 const next=await seal(identity,id,rev+1,{...previous,history,question:rev===99?null:question});
 if(await guard.commit(identity,id,rev,lease)!==rev+1)return {status:"conflict"};
 committed=true;
 return {status:"ok",...next};
 }finally{if(!committed){try{await guard.release(identity,id,rev,lease);}catch{/* Lease expires automatically; preserve original outcome. */}}}
 },
 async delete(identity,token){const meta=await continuation.verify(identity,token);return meta?guard.delete(identity,meta.sessionId):false;}
 };
}
