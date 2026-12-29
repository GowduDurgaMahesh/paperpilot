// Isolate-local registry: no persistence or guarantee of cross-request continuity.
export function createInterviewRegistry(now=Date.now){
 const sessions=new Map(), ttl=30*60*1000;
 function owner(identity){if(typeof identity?.sub!=="string"||!identity.sub.trim())throw new TypeError("Authenticated identity required");return identity.sub;}
 function sweep(){for(const [id,s] of sessions)if(now()-s.last>=ttl)sessions.delete(id);}
 return {
  create(identity,service){const user=owner(identity);sweep();if(sessions.size>=100)throw new Error("INTERVIEW_CAPACITY_REACHED");const id=crypto.randomUUID();sessions.set(id,{user,service,last:now()});return id;},
  get(identity,id){const user=owner(identity);sweep();const s=sessions.get(id);if(!s||s.user!==user)return null;s.last=now();return s.service;},
  delete(identity,id){const user=owner(identity);sweep();const s=sessions.get(id);if(!s||s.user!==user)return false;return sessions.delete(id);},
  sweep
 };
}
