interface Statement {
 bind(...values: (string|number)[]): Statement;
 all<T>(): Promise<{results:T[]}>;
 first<T>(): Promise<T|null>;
 run(): Promise<{meta:{changes:number}}>;
}
export interface SessionDatabase {prepare(sql:string):Statement}
const hex=(bytes:Uint8Array)=>Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
export const newCredential=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
export async function credentialHash(token:string){
 if(!/^[a-f0-9]{64}$/.test(token)) throw new Error("INVALID_CREDENTIAL");
 return hex(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token))));
}
export async function issueNonce(db:SessionDatabase,now:number){
 const nonce=newCredential();
 await db.prepare("INSERT INTO auth_nonces(nonce_hash,expires_at) VALUES (?,?)").bind(await credentialHash(nonce),now+300).run();
 return nonce;
}
export async function consumeNonce(db:SessionDatabase,nonce:string,now:number){
 const result=await db.prepare("DELETE FROM auth_nonces WHERE nonce_hash=? AND expires_at>?").bind(await credentialHash(nonce),now).run();
 return result.meta.changes===1;
}
export async function issueSession(db:SessionDatabase,profileId:string,now:number){
 const token=newCredential();
 await db.prepare("INSERT INTO auth_sessions(token_hash,profile_id,created_at,expires_at) VALUES (?,?,?,?)").bind(await credentialHash(token),profileId,now,now+28800).run();
 return token;
}
export async function lookupSession(db:SessionDatabase,token:string,now:number){
 return db.prepare("SELECT profile_id FROM auth_sessions WHERE token_hash=? AND revoked_at IS NULL AND expires_at>? AND created_at<=?").bind(await credentialHash(token),now,now).first<{profile_id:string}>();
}
export async function revokeSession(db:SessionDatabase,token:string,now:number){
 await db.prepare("UPDATE auth_sessions SET revoked_at=? WHERE token_hash=? AND revoked_at IS NULL").bind(now,await credentialHash(token)).run();
}
