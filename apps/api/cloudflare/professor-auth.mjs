// Server-only configuration. Never derive domains or administrators from request data.
export async function authenticateProfessor(request,authClient,allowedDomains){
 const match=/^Bearer ([^\s,]+)$/i.exec(request.headers.get("Authorization")??"");
 if(!match||match[1].length>8192||!(allowedDomains instanceof Set))return null;
 try{
 const {data,error}=await authClient.auth.getUser(match[1]);const u=data?.user;
 if(error||u?.is_anonymous!==false||typeof u.id!=="string"||!u.id.trim()||typeof u.email!=="string"||typeof u.email_confirmed_at!=="string"||!Number.isFinite(Date.parse(u.email_confirmed_at)))return null;
 const email=u.email.trim().toLowerCase();if(email.length>254||!/^[^\s@]+@[a-z0-9.-]+$/.test(email)||!allowedDomains.has(email.split("@")[1]))return null;
 return Object.freeze({sub:u.id,email,emailVerifiedAt:Date.parse(u.email_confirmed_at)});
 }catch{return null;}
}
export function isReviewAdmin(identity,adminIds,targetId){
 return typeof identity?.sub==="string"&&identity.sub!==targetId&&adminIds instanceof Set&&adminIds.has(identity.sub);
}
