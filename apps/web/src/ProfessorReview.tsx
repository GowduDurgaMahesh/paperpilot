import {useState,useRef,useEffect} from "react";
import type {SupabaseClient} from "@supabase/supabase-js";
import "./review.css";

type Saved={id:string;title:string;version:string};
type Person={email:string;institution:string};
type Application=Person & {account:string;ticket:string;directory:string;state:string};
type Overview={
 state:string;code:string|null;projects:Saved[];sent:(Saved & {email:string})[];
 received:Saved[];queue:Application[]|null;
};
type Copy={title:string;version:string;abstract:string|null;manuscript:string|null};
const messages:Record<string,string>={
 eligibility:"Use a confirmed institutional address (.edu, .ac.xx or .edu.xx), an institution name and an HTTPS faculty directory page.",
 unavailable:"Access is unavailable. Check the code or refresh the list.",
 existing:"You already have an application. Refresh to see its status.",
 stale:"This version was already shared or the saved project changed. Refresh and review the version.",
 limit:"Ten shares are active. Revoke one before sharing another."
};
const stamp=(version:string)=>new Date(version).toLocaleString();
export default function ProfessorReview({client,account}:{client:SupabaseClient;account:string}){
 const [data,setData]=useState<Overview|null>(null);
 const [recipient,setRecipient]=useState<Person|null>(null);
 const [copy,setCopy]=useState<Copy|null>(null);
 const [project,setProject]=useState(""),[code,setCode]=useState("");
 const [institution,setInstitution]=useState(""),[directory,setDirectory]=useState("");
 const [busy,setBusy]=useState(false),[note,setNote]=useState("");
 const lock=useRef(false);
 const chosen=data?.projects.find(x=>x.id===project);
 useEffect(()=>{
   if(!copy)return;
   const hide=()=>setCopy(null);
   const timer=setTimeout(hide,300000);
   document.addEventListener("visibilitychange",hide);
   return ()=>{clearTimeout(timer);document.removeEventListener("visibilitychange",hide);};
 },[copy]);
 async function run(op:string,args:Record<string,string>={},success=""){
   if(lock.current)return;
   lock.current=true;setBusy(true);setCopy(null);setRecipient(null);setNote("");
   try{
     const session=await client.auth.getSession();
     if(session.data.session?.user.id!==account)throw Error();
     const response=await client.rpc("paperpilot_review",{op,args});
     if(response.error||!response.data)throw Error();
     const next=response.data;
     if(next.error){setNote(messages[next.error]??"Refresh and try again.");return;}
     if(op==="lookup")setRecipient(next);
     else if(op==="open")setCopy(next);
     else {setData(next);setProject("");setCode("");setInstitution("");setDirectory("");}
     setNote(success);
   }catch{setNote("Review service unavailable. Confirm your email and refresh before trying again.");}
   finally{lock.current=false;setBusy(false);}
 }
 return <section className="text-panel review8" aria-label="Professor review">
  <div className="text-panel-heading"><div><h3>Professor review</h3>
   <p>Choose a saved version and a verified recipient. Everything else stays private.</p></div></div>
  <div className="review-body">
   <button className="button button-secondary" disabled={busy} onClick={()=>void run("list")}>{data?"Refresh reviews":"Manage reviews"}</button>
   {data&&<fieldset disabled={busy}>
    <h3>Share a saved version</h3>
    {data.projects.length===0?<p>Save a project above, then refresh reviews to select it.</p>:<>
     <label>Saved version<select value={project} onChange={e=>{setProject(e.target.value);setRecipient(null);setNote("");}}>
      <option value="">Choose a project</option>
      {data.projects.map(x=><option key={x.id} value={x.id}>{x.title} · {stamp(x.version)}</option>)}
     </select></label>
     <label>Professor code<input value={code} maxLength={36} onChange={e=>{setCode(e.target.value.trim());setRecipient(null);setNote("");}}/></label>
     <button className="button button-secondary" disabled={!chosen||!/^([0-9a-f]{8}-)([0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(code)} onClick={()=>void run("lookup",{code})}>Check recipient</button>
     {recipient&&chosen&&<div className="review-card"><strong>{recipient.email} · {recipient.institution}</strong>
      <p>Share the title, abstract and manuscript of “{chosen.title}” saved {stamp(chosen.version)}. Unsaved edits, future changes and interviews stay private. Revoking prevents future access but cannot retrieve copies already seen or saved.</p>
      <button className="button button-primary" onClick={()=>void run("share",{code,project,version:chosen.version},"Version shared in the professor’s inbox.")}>Share this version</button>
     </div>}
    </>}
    <h3>Active shares ({data.sent.length})</h3>
    {data.sent.map(x=><div className="review-card" key={x.id}><strong>{x.title}</strong><p>{stamp(x.version)} · {x.email}</p>
     <button className="button button-secondary" onClick={()=>void run("revoke",{id:x.id},"Access revoked.")}>Revoke access</button></div>)}
    <h3>Professor verification</h3>
    {data.state==="pending"?<p>Awaiting manual review of your institutional email and faculty listing.</p>:data.code?<>
     <p>Approved. Give your recipient code directly to authors who want to share with you.</p><code>{data.code}</code>
     <h3>Shared with me ({data.received.length})</h3>
     {data.received.map(x=><button className="button button-secondary" key={x.id} onClick={()=>void run("open",{id:x.id})}>{x.title} · {stamp(x.version)}</button>)}
     {copy&&<article className="review-card"><h3>{copy.title}</h3><small>{stamp(copy.version)} · Read only · Closes in five minutes or when you leave this tab.</small>
       <h4>Abstract</h4><p>{copy.abstract||"No abstract supplied."}</p><h4>Manuscript</h4><p>{copy.manuscript||"No text supplied."}</p>
       <button className="button button-secondary" onClick={()=>setCopy(null)}>Close manuscript</button></article>}
    </>:<details><summary>{data.state==="rejected"?"Application declined · Apply again":"Apply as a professor"}</summary>
      <p>Sign in with a confirmed .edu, .ac.xx or .edu.xx email. A reviewer will check your email, institution and public staff listing. Authors with your approved code can see your email and institution.</p>
      <label>Institution<input maxLength={160} value={institution} onChange={e=>setInstitution(e.target.value)}/></label>
      <label>Public faculty profile URL<input type="url" maxLength={500} placeholder="https://…" value={directory} onChange={e=>setDirectory(e.target.value)}/></label>
      <button className="button button-primary" disabled={institution.trim().length<2||!directory.startsWith("https://")} onClick={()=>void run("apply",{institution,directory},"Application submitted for manual review.")}>Request verification</button>
    </details>}
    {data.queue&&<><h3>Manual verification ({data.queue.length})</h3>
      <p>Check the institution’s official staff directory independently. Verify the exact address and teaching role before approving.</p>
      {data.queue.map(x=><div className="review-card" key={x.ticket}><strong>{x.email} · {x.state}</strong>
      <p>{x.institution}</p><p>{x.directory}</p>
      {x.state==="pending"&&<button className="button button-primary" onClick={()=>void run("approve",{ticket:x.ticket,account:x.account},"Professor verified.")}>Approve professor</button>}
      <button className="button button-secondary" onClick={()=>{if(window.confirm("Decline verification and revoke all incoming shares for this account?"))void run("reject",{ticket:x.ticket,account:x.account},"Verification removed.");}}>{x.state==="pending"?"Decline":"Remove verification"}</button>
      </div>)}</>}
   </fieldset>}
   <div role="status">{busy?"Checking access…":note}</div>
  </div>
 </section>;
}
