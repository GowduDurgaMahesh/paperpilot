// Internal prototype. No provider, manuscript storage or public endpoint.
export function createInterviewCoordinator(guard,continuation){
 return {
 async start(identity){const id=await guard.create(identity);try{return await continuation.issue(identity,id,0);}catch(error){await guard.delete(identity,id);throw error;}},
 async advance(identity,token,operation){
  const state=await continuation.verify(identity,token);if(!state)return {status:"invalid"};
  const {sessionId,revision}=state;
  const lease=await guard.claim(identity,sessionId,revision);if(!lease)return {status:"conflict"};
  try{
   const result=await operation();
   const nextToken=await continuation.issue(identity,sessionId,revision+1);
   const next=await guard.commit(identity,sessionId,revision,lease);
   if(next!==revision+1)return {status:"conflict"};
   return {status:"ok",result,token:nextToken};
  }finally{await guard.release(identity,sessionId,revision,lease);}
 },
 async delete(identity,token){const state=await continuation.verify(identity,token);return state?guard.delete(identity,state.sessionId):false;}
 };
}
