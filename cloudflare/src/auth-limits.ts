import type {SessionDatabase} from "./session";
export async function allowAuthAttempt(db:SessionDatabase,ip:string,route:"nonce"|"login",secret:string,now:number){
 if(!ip||ip.length>64||secret.length<32) return false;
 const window=Math.floor(now/300);
 const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 const hash=await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(JSON.stringify([ip,route,window])));
 const bucket=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,"0")).join("");
 const limit=route==="login"?10:20;
 const result=await db.prepare("INSERT INTO auth_rate_limits(bucket,expires_at,attempts) VALUES (?,?,1) ON CONFLICT(bucket) DO UPDATE SET attempts=attempts+1 WHERE attempts<?").bind(bucket,(window+1)*300,limit).run();
 return result.meta.changes===1;
}
export async function cleanupExpiredAuth(db:SessionDatabase,now:number){
 for(const [table,column] of [["auth_nonces","nonce_hash"],["auth_sessions","token_hash"],["auth_rate_limits","bucket"]] as const){
  await db.prepare("DELETE FROM "+table+" WHERE "+column+" IN (SELECT "+column+" FROM "+table+" WHERE expires_at<=? ORDER BY expires_at LIMIT 500)").bind(now).run();
 }
}
