// Requires local proposal schema; no request content stored.
export function createInterviewRateLimit(db,{limit=10,now=Date.now}={}){
 if(!Number.isSafeInteger(limit)||limit<1)throw Error("INVALID_RATE_LIMIT");
 return {async reserve(identity){if(typeof identity?.sub!=="string"||!identity.sub)return false;const minute=Math.floor(now()/60000);return !!await db.prepare("INSERT INTO interview_request_rate(owner_id,minute,used) VALUES(?,?,1) ON CONFLICT(owner_id,minute) DO UPDATE SET used=used+1 WHERE used<? RETURNING used").bind(identity.sub,minute,limit).first();},async cleanup(){await db.prepare("DELETE FROM interview_request_rate WHERE minute<?").bind(Math.floor(now()/60000)).run();}};
}
