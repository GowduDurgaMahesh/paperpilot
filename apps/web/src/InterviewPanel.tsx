import {useRef,useState} from "react";
type Receipt={accepted:true;provider:string;policyVersion:string;consentedAt:string;proof:string};
type Session={state:string;proof:string;token:string};
type Question={text:string;purpose:string;answerHint?:string};
type Props={filename:string;documentText:string;request:(path:string,body:unknown)=>Promise<unknown>;providerLabel:string};
export default function InterviewPanel({filename,documentText,request,providerLabel}:Props){
 const [accepted,setAccepted]=useState(false),[session,setSession]=useState<Session|null>(null),[receipt,setReceipt]=useState<Receipt|null>(null),[question,setQuestion]=useState<Question|null>(null),[answer,setAnswer]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const lock=useRef(false);
 function apply(value:unknown){const s=value as Session;if(typeof s?.state!=="string"||typeof s.proof!=="string"||typeof s.token!=="string")throw Error("Invalid response");const state=JSON.parse(s.state);if(state.question!==null&&typeof state.question?.text!=="string")throw Error("Invalid question");setSession(s);setQuestion(state.question);setAnswer("");}
 async function perform(action:()=>Promise<void>){if(lock.current)return;lock.current=true;setBusy(true);setError("");try{await action();}catch{setError("Interview request could not be completed. Retry, renew consent, or end the interview.");}finally{lock.current=false;setBusy(false);}}
 async function consent(){const r=await request("consent",{accepted:true}) as Receipt;if(r?.accepted!==true||typeof r.proof!=="string")throw Error("Invalid consent");setReceipt(r);return r;}
 return <section className="text-panel" aria-label="Research interview"><div className="text-panel-heading"><div><h3>Research interview</h3><p>Discuss your manuscript through guided questions.</p></div></div><div style={{padding:"18px"}}>
 <p>With your permission, selected manuscript excerpts and answers are sent to {providerLabel}. Coverage may be partial. Interview state stays in browser memory; refreshing or closing this page loses progress.</p>
 {!session&&<><label><input type="checkbox" checked={accepted} disabled={busy} onChange={e=>setAccepted(e.target.checked)}/> I agree to the described AI processing.</label><button className="button button-primary" disabled={!accepted||busy} onClick={()=>void perform(async()=>{const r=await consent();apply(await request("start",{filename,documentText,consent:r}));})}>Start interview</button></>}
 {session&&question&&<><h3>{question.text}</h3><p>{question.purpose}</p>{question.answerHint&&<p>{question.answerHint}</p>}<label htmlFor="interview-answer">Your answer</label><textarea id="interview-answer" rows={5} maxLength={5000} value={answer} disabled={busy} onChange={e=>setAnswer(e.target.value)} style={{width:"100%",background:"var(--surface)",color:"var(--text)",font:"inherit"}}/><button className="button button-primary" disabled={busy||!answer.trim()} onClick={()=>void perform(async()=>apply(await request("advance",{...session,answer,consent:receipt})))}>Submit answer</button><button className="button button-secondary" disabled={busy} onClick={()=>void perform(async()=>{await consent();})}>Renew consent</button></>}
 {session&&!question&&<p role="status">Interview completed.</p>}
 {session&&<button className="button button-secondary" disabled={busy} onClick={()=>void perform(async()=>{const token=session.token;setSession(null);setReceipt(null);setQuestion(null);setAnswer("");setAccepted(false);try{await request("delete",{token});}catch{setError("Local interview cleared. Server session metadata could not be deleted immediately and will expire.");}})}>End interview</button>}
 {busy&&<p role="status">Processing…</p>}{error&&<p role="alert">{error}</p>}</div></section>;
}
