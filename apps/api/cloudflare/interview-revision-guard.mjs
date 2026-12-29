// No manuscript, question, answer or token storage.
export function createRevisionGuard(db,now=Date.now){
 const ttl=1800000, leaseMs=30000;
 function owner(identity){if(typeof identity?.sub!=="string"||!identity.sub.trim())throw new TypeError("Authenticated owner required");return identity.sub;}
 function valid(id,rev){if(typeof id!=="string"||!id||id.length>128||!Number.isInteger(rev)||rev<0||rev>100)throw new TypeError("Invalid session revision");}
 return {
 async create(identity){const user=owner(identity),id=crypto.randomUUID();const t=now();const row=await db.prepare("INSERT INTO interview_revision_guard(session_id,owner_id,revision,expires_at) SELECT ?,?,0,? WHERE (SELECT COUNT(*) FROM interview_revision_guard WHERE expires_at>?)<100 AND (SELECT COUNT(*) FROM interview_revision_guard WHERE owner_id=? AND expires_at>?)<5 RETURNING session_id").bind(id,user,t+ttl,t,user,t).first();if(!row)throw Error("INTERVIEW_CAPACITY_REACHED");return id;},
 async claim(identity,id,rev){const user=owner(identity);valid(id,rev);const t=now(),lease=crypto.randomUUID();const row=await db.prepare("UPDATE interview_revision_guard SET lease_id=?,lease_until=? WHERE session_id=? AND owner_id=? AND revision=? AND expires_at>? AND (lease_id IS NULL OR lease_until<=?) AND revision<100 RETURNING revision").bind(lease,t+leaseMs,id,user,rev,t,t).first();return row?lease:null;},
 async commit(identity,id,rev,lease){const user=owner(identity);valid(id,rev);const t=now();const row=await db.prepare("UPDATE interview_revision_guard SET revision=revision+1,expires_at=?,lease_id=NULL,lease_until=NULL WHERE session_id=? AND owner_id=? AND revision=? AND lease_id=? AND lease_until>? AND expires_at>? AND revision<100 RETURNING revision").bind(t+ttl,id,user,rev,lease,t,t).first();return row?.revision??null;},
 async release(identity,id,rev,lease){const user=owner(identity);valid(id,rev);return !!await db.prepare("UPDATE interview_revision_guard SET lease_id=NULL,lease_until=NULL WHERE session_id=? AND owner_id=? AND revision=? AND lease_id=? RETURNING revision").bind(id,user,rev,lease).first();},
 async delete(identity,id){const user=owner(identity);valid(id,0);return !!await db.prepare("DELETE FROM interview_revision_guard WHERE session_id=? AND owner_id=? RETURNING session_id").bind(id,user).first();},
 async cleanup(){return db.prepare("DELETE FROM interview_revision_guard WHERE expires_at<=?").bind(now()).run();}
 };
}
