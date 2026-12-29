// Proofs are returned to browser memory only; never persist state or proof.
const enc=new TextEncoder();
export async function createStateIntegrity(secret){
 if(!(secret instanceof Uint8Array)||secret.length<32)throw new TypeError("Strong secret required");
 const key=await crypto.subtle.importKey("raw",secret,{name:"HMAC",hash:"SHA-256"},false,["sign","verify"]);
 function payload(identity,sessionId,revision,state){
 if(typeof identity?.sub!=="string"||!identity.sub.trim()||typeof sessionId!=="string"||!sessionId||sessionId.length>128||!Number.isInteger(revision)||revision<0||revision>100||typeof state!=="string"||!state.length||state.length>3000000)throw new TypeError("Invalid state");
 return enc.encode(JSON.stringify(["paperpilot-interview-state-v1",identity.sub,sessionId,revision,state]));
 }
 return {
 async sign(identity,id,revision,state){const bytes=new Uint8Array(await crypto.subtle.sign("HMAC",key,payload(identity,id,revision,state)));return Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");},
 async verify(identity,id,revision,state,proof){try{if(typeof proof!=="string"||!/^[0-9a-f]{64}$/.test(proof))return false;return await crypto.subtle.verify("HMAC",key,Uint8Array.from(proof.match(/../g),x=>parseInt(x,16)),payload(identity,id,revision,state));}catch{return false;}}
 };
}
