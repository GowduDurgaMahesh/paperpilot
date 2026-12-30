import {useEffect,useRef,useState} from "react";
import type {createInterviewTransport} from "./interviewTransport";
import "./interview.css";

const prompts=[
 [
  ["What gap does this study address, and what changes if you close it?","Name an earlier finding and explain what remains uncertain.","Connect the contribution to a specific gap in prior work."],
  ["How did you choose the study design and comparison group?","Describe the sample, baseline and one design trade-off.","Justify the comparison and explain how you selected the sample."]
 ],
 [
  ["Which result provides the strongest evidence for your claim?","Give a measurement or observation and explain its uncertainty.","Report the result alongside its uncertainty and baseline."],
  ["What else could explain the effect you described?","Identify a confounder and how you would control it.","Test a competing explanation before attributing the effect."]
 ],
 [
  ["Where might your conclusion stop applying?","Consider a new setting, population or time period.","State where the evidence supports generalization and where it ends."],
  ["How could another researcher check your finding?","Name the data, procedure and result needed for replication.","Add a concrete replication procedure and a criterion for success."]
 ]
] as const;
type Prompt=typeof prompts[number][number];
type Entry={prompt:Prompt;answer:string;local:boolean};
type Props={documentText:string;request:ReturnType<typeof createInterviewTransport>;providerLabel:string};

export default function InterviewPanel({documentText,request,providerLabel}:Props){
 const [excerpt,setExcerpt]=useState("");
 const [answer,setAnswer]=useState("");
 const [accepted,setAccepted]=useState(0);
 const [current,setCurrent]=useState<Prompt|null>(null);
 const [history,setHistory]=useState<Entry[]>([]);
 const [local,setLocal]=useState(false);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const active=useRef<AbortController|null>(null);
 const done=history.length===prompts.length;

 function clear(){
   active.current?.abort();
   active.current=null;
   setBusy(false);setCurrent(null);setHistory([]);setLocal(false);
   setExcerpt("");setAnswer("");setAccepted(0);setError("");
 }
 useEffect(()=>{
   const close=()=>clear();
   window.addEventListener("pagehide",close);
   return ()=>{window.removeEventListener("pagehide",close);active.current?.abort();active.current=null;};
 },[]);
 useEffect(()=>{
   if(!accepted&&!local)return;
   const id=setTimeout(()=>{clear();setError("Interview expired. Start again with a new excerpt.");},accepted?Math.max(0,accepted+1800000-Date.now()):1800000);
   return ()=>clearTimeout(id);
 },[accepted,local]);

 async function advance(practice:boolean){
   const input=(current?answer:excerpt).trim();
   if(!input||busy||active.current||done)return;
   const entries=current?[...history,{prompt:current,answer:input,local}]:[];
   if(entries.length===prompts.length){
     setHistory(entries);setAnswer("");setCurrent(null);setError("");return;
   }
   if(!practice&&(!accepted||Date.now()-accepted>=1800000)){clear();return;}
   const controller=new AbortController();
   active.current=controller;
   const timer=setTimeout(()=>controller.abort(),25000);
   setBusy(true);setError("");
   try{
     const choice=practice?0:await request(entries.length,input,accepted,controller.signal);
     if(active.current!==controller)return;
     setCurrent(prompts[entries.length]![choice]);
     setLocal(practice);setHistory(entries);setAnswer("");
     if(practice)setAccepted(0);
   }catch(e){
     if(active.current!==controller)return;
     const code=e instanceof Error?e.message:"";
     setError(code==="429"?"Daily AI limit reached. Try after midnight UTC or continue locally.":code==="401"?"Session expired. Sign in again or continue locally.":code==="403"?"Consent expired. Clear the interview to restart or continue locally.":"AI selection is unavailable. Your current work is still here. Retry or continue locally.");
   }finally{
     clearTimeout(timer);
     if(active.current===controller){active.current=null;setBusy(false);}
   }
 }

 const finalTurn=!!current&&history.length===2;
 return <section className="text-panel interview7" aria-label="Research interview">
  <div className="text-panel-heading"><div><h3>Research interview</h3>
   <p>Prepare for three questions about your study, evidence and limitations.</p></div></div>
  <div className="interview-body">
   {!current&&!done&&<>
    <label htmlFor="interview-excerpt">Research excerpt</label>
    <textarea id="interview-excerpt" autoComplete="off" spellCheck={false} value={excerpt} disabled={busy} maxLength={1200} rows={4}
      placeholder="Paste a short passage or describe your study." onChange={e=>{setExcerpt(e.target.value);setAccepted(0);setError("");}}/>
    <small>{excerpt.length} / 1,200 characters</small>
    {documentText&&<button className="button button-secondary" disabled={busy} onClick={()=>{setExcerpt(documentText.slice(0,1200));setAccepted(0);setError("");}}>Use opening excerpt</button>}
    <p>{providerLabel} selects from prepared questions using text similarity. It does not grade answers. AI mode sends only this excerpt and the first two answers, one at a time. Local practice uses fixed prompts without sending your text.</p>
    <p>Interview content stays in tab memory for up to 30 minutes. Reloading or clearing removes it. Supabase keeps daily usage counts. Up to 15 AI requests per account daily, subject to shared availability.</p>
    <label className="interview-consent"><input type="checkbox" checked={!!accepted} disabled={busy||!excerpt.trim()} onChange={e=>setAccepted(e.target.checked?Date.now():0)}/> I agree to Supabase processing this excerpt and my first two answers for question selection.</label>
   </>}
   {current&&<>
    <small>Question {history.length+1} of 3 · {local?"Local practice":"AI-selected"}</small>
    <h3 aria-live="polite">{current[0]}</h3><p>{current[1]}</p>
    <details><summary>Review excerpt</summary><p>{excerpt}</p></details>
    <label htmlFor="interview-answer">Your answer</label>
    <textarea id="interview-answer" rows={4} value={answer} disabled={busy} autoComplete="off" spellCheck={false} maxLength={1200} onChange={e=>setAnswer(e.target.value)}/>
    <small>{answer.length} / 1,200 · {finalTurn||local?"This answer stays on this device.":"Submitting sends this answer to Supabase."}</small>
   </>}
   {busy&&<p role="status">Selecting a question…</p>}
   {error&&<p role="alert">{error}</p>}
   {done&&<><h3 role="status">Interview complete</h3><p>Review your answers and use the revision suggestions to refine your paper.</p></>}
   {history.length>0&&<ol>{history.map(({prompt,answer:response,local:offline},index)=>
    <li key={index}><strong>{prompt[0]}</strong><p>{response}</p><small>{offline?"Local practice":"AI-selected"} · {prompt[2]}</small></li>)}</ol>}
   <div className="interview-actions">
    {!done&&<button className="button button-primary" disabled={busy||!(current?answer:excerpt).trim()||(!accepted&&!local)} onClick={()=>void advance(local)}>
     {finalTurn?"Finish interview":error&&accepted?"Retry":current?"Submit answer":"Start AI interview"}</button>}
    {!done&&!local&&!finalTurn&&<button className="button button-secondary" disabled={busy||!(current?answer:excerpt).trim()} onClick={()=>void advance(true)}>{current?"Continue locally":"Practice locally"}</button>}
    <button className="button button-secondary" onClick={clear}>Clear interview</button>
   </div>
  </div>
 </section>;
}
