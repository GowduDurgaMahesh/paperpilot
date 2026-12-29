import {isReviewAdmin} from "./professor-auth.mjs";
// Internal service. Identity must come from trusted authentication adapters.
export function createProfessorVerification(db,adminIds,now=Date.now){
 return {
 async register(identity,institution){
 if(typeof identity?.sub!=="string"||!identity.sub||typeof identity.email!=="string"||!Number.isFinite(identity.emailVerifiedAt)||typeof institution!=="string"||!institution.trim()||institution.trim().length>200)throw Error("INVALID_VERIFICATION");
 return await db.prepare("INSERT INTO professor_verifications(user_id,institutional_email,institution,email_verified_at) VALUES(?,?,?,?) ON CONFLICT(user_id) DO NOTHING RETURNING status").bind(identity.sub,identity.email,institution.trim(),identity.emailVerifiedAt).first()??null;
 },
 async review(admin,target,decision){
 if(!isReviewAdmin(admin,adminIds,target))throw Error("FORBIDDEN");
 if(!["approved","rejected","revoked"].includes(decision))throw Error("INVALID_DECISION");
 const previous=decision==="revoked"?"approved":"pending";
 return await db.prepare("UPDATE professor_verifications SET status=?,reviewed_by=?,reviewed_at=? WHERE user_id=? AND status=? RETURNING status").bind(decision,admin.sub,now(),target,previous).first()??null;
 },
 async isApproved(identity){
 if(typeof identity?.sub!=="string"||typeof identity.email!=="string"||!Number.isFinite(identity.emailVerifiedAt))return false;
 return !!await db.prepare("SELECT user_id FROM professor_verifications WHERE user_id=? AND institutional_email=? AND email_verified_at=? AND status='approved'").bind(identity.sub,identity.email,identity.emailVerifiedAt).first();
 }
 };
}
