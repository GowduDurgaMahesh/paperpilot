// Local test entry point only. Never deploy.
import {createRevisionGuard} from "./interview-revision-guard.mjs";
export default {async fetch(request,env){
 if(request.method!=="POST")return new Response("ready");
 let time=0;const g=createRevisionGuard(env.DB,()=>time),a={sub:"fixture-a"},b={sub:"fixture-b"};
 const check=(condition,label)=>{if(!condition)throw new Error(label);};
 const id=await g.create(a);
 try{
 check(await g.claim(b,id,0)===null,"owner isolation");
 const claims=await Promise.all([g.claim(a,id,0),g.claim(a,id,0)]);
 check(claims.filter(Boolean).length===1,"concurrent claim");
 const lease=claims.find(Boolean);
 check(await g.commit(a,id,0,"wrong")===null,"wrong lease");
 check(await g.commit(a,id,0,lease)===1,"commit");
 check(await g.claim(a,id,0)===null,"replay");
 const next=await g.claim(a,id,1);check(!!next,"next revision");
 time=30001;check(await g.commit(a,id,1,next)===null,"expired lease");
 const retry=await g.claim(a,id,1);check(!!retry,"retry");
 check(await g.release(a,id,1,next)===false,"stale release");
 check(await g.release(a,id,1,retry)===true,"release");
 check(await g.delete(b,id)===false,"cross owner delete");
 time=1800001;check(await g.claim(a,id,1)===null,"expired session");
 await g.cleanup();
 const row=await env.DB.prepare("SELECT session_id FROM interview_revision_guard WHERE session_id=?").bind(id).first();
 check(!row,"cleanup");
 return Response.json({ok:true});
 }finally{await g.delete(a,id);}
}};
