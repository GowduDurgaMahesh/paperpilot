import {GoogleKeys} from "./google-keys";
import {verifyIdentityToken} from "./token-verification";
import {issueNonce,consumeNonce,issueSession,lookupSession,revokeSession,type SessionDatabase} from "./session";
const keys=new GoogleKeys();
export interface AuthEnv { DB:SessionDatabase; GOOGLE_CLIENT_ID:string }
export async function handleAuth(request:Request,env:AuthEnv):Promise<Response>{
 const reply=(status:number,body:unknown)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
 const path=new URL(request.url).pathname;
 const now=Math.floor(Date.now()/1000);
 if(!env.GOOGLE_CLIENT_ID||!env.DB) return reply(503,{error:"AUTH_NOT_CONFIGURED"});
 try{
  if(path==="/api/auth/nonce"&&request.method==="POST") return reply(200,{nonce:await issueNonce(env.DB,now)});
  if(path==="/api/auth/login"&&request.method==="POST"){
   if(request.headers.get("Content-Type")?.split(";")[0].trim()!=="application/json"||!request.body) return reply(415,{error:"INVALID_CONTENT_TYPE"});
   const reader=request.body.getReader();let size=0,raw="";const decoder=new TextDecoder("utf-8",{fatal:true});
   try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>20000){await reader.cancel();return reply(413,{error:"REQUEST_TOO_LARGE"});}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();}finally{reader.releaseLock();}
   const body=JSON.parse(raw);
   if(typeof body?.token!=="string"||typeof body?.nonce!=="string"||!/^[a-f0-9]{64}$/.test(body.nonce))return reply(400,{error:"INVALID_REQUEST"});
   const identity=await verifyIdentityToken(body.token,await keys.get(),{issuer:"https://accounts.google.com",audience:env.GOOGLE_CLIENT_ID},now,body.nonce);
   if(!await consumeNonce(env.DB,body.nonce,now))return reply(401,{error:"INVALID_AUTHENTICATION"});
   let profile=await env.DB.prepare("SELECT profile_id FROM identities WHERE issuer=? AND subject=?").bind(identity.issuer,identity.subject).first<{profile_id:string}>();
   if(!profile){
    if(body.acceptRegistration!==true)return reply(403,{error:"REGISTRATION_CONSENT_REQUIRED"});
    await env.DB.prepare("INSERT INTO account_registrations(issuer,subject,profile_id) VALUES (?,?,?) ON CONFLICT(issuer,subject) DO NOTHING").bind(identity.issuer,identity.subject,crypto.randomUUID()).run();
    profile=await env.DB.prepare("SELECT profile_id FROM identities WHERE issuer=? AND subject=?").bind(identity.issuer,identity.subject).first<{profile_id:string}>();
    if(!profile)return reply(503,{error:"ACCOUNT_NOT_AVAILABLE"});
   }
   return reply(200,{token:await issueSession(env.DB,profile.profile_id,now),expiresIn:28800});
  }
  if((path==="/api/auth/session"&&request.method==="GET")||(path==="/api/auth/logout"&&request.method==="POST")){
   const token=request.headers.get("Authorization")?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
   if(!token)return reply(401,{error:"AUTHENTICATION_REQUIRED"});
   const session=await lookupSession(env.DB,token,now);
   if(!session)return reply(401,{error:"INVALID_SESSION"});
   if(path.endsWith("/logout")){await revokeSession(env.DB,token,now);return reply(200,{revoked:true});}
   return reply(200,{profileId:session.profile_id});
  }
  return reply(405,{error:"METHOD_NOT_ALLOWED"});
 }catch{return reply(401,{error:"AUTHENTICATION_FAILED"});}
}
