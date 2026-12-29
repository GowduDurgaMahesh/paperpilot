// Prototype only: metadata, not manuscript or answers. Replay prevention is not provided.
const enc=new TextEncoder();
const b64=b=>btoa(String.fromCharCode(...b)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const un64=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
export async function createContinuation(secret,now=Date.now){
 if(!(secret instanceof Uint8Array)||secret.length<32)throw new TypeError("Strong secret required");
 const key=await crypto.subtle.importKey("raw",secret,{name:"HMAC",hash:"SHA-256"},false,["sign","verify"]);
 return {
 async issue(identity,sessionId,revision){
  if(typeof identity?.sub!=="string"||!identity.sub.trim()||typeof sessionId!=="string"||!sessionId||sessionId.length>128||!Number.isSafeInteger(revision)||revision<0||revision>100)throw new TypeError("Invalid continuation");
  const payload=b64(enc.encode(JSON.stringify({sub:identity.sub,sid:sessionId,rev:revision,exp:now()+1800000})));
  return payload+"."+b64(new Uint8Array(await crypto.subtle.sign("HMAC",key,enc.encode(payload))));
 },
 async verify(identity,token){
  if(typeof identity?.sub!=="string"||!identity.sub.trim()||typeof token!=="string"||token.length>4096)return null;
  try{const parts=token.split(".");if(parts.length!==2||!parts.every(p=>/^[A-Za-z0-9_-]+$/.test(p)))return null;
  if(!await crypto.subtle.verify("HMAC",key,un64(parts[1]),enc.encode(parts[0])))return null;
  const p=JSON.parse(new TextDecoder().decode(un64(parts[0])));
  if(p.sub!==identity.sub||!Number.isSafeInteger(p.exp)||p.exp<=now()||typeof p.sid!=="string"||!Number.isSafeInteger(p.rev)||p.rev<0||p.rev>100)return null;
  return {sessionId:p.sid,revision:p.rev};
  }catch{return null;}
 }
 };
}
