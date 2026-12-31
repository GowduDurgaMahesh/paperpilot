import {useState,useMemo,useRef,useEffect} from "react"
import {normalize,candidates,parseWork,flags,report,type Entry,type Source} from "./verification"
import "./novelty.css"

const blank:Entry={id:"",title:"",year:"",claim:"",evidence:"",locator:"",notes:"",verdict:"Unresolved",record:null}
export default function VerificationPanel({question,documentText,sources}:{question:string;documentText:string;sources:(Source & {retrieved:string;imported?:boolean;provider?:"Crossref"})[]}){
  const [draft,set]=useState(blank)
  const [rows,save]=useState<Entry[]>([])
  const [status,say]=useState("")
  const [busy,wait]=useState(false)
  const active=useRef<AbortController|null>(null)
  useEffect(()=>()=>active.current?.abort(),[])
  const ids=useMemo(()=>candidates(documentText),[documentText])
  const id=normalize(draft.id)
  const source=sources.find(s=>id&&normalize(s.doi??"")===id)
  const warnings=flags(draft)
  const output=useMemo(()=>report(rows,question),[rows,question])
  function choose(value:string){
    if(id && (draft.evidence||draft.notes||draft.locator) && normalize(value)!==id && !window.confirm("Changing the DOI clears the excerpt, location and notes. Continue?"))return
    set(d=>({...d,...(id&&normalize(value)!==id?{evidence:"",locator:"",notes:""}:{}),id:value,record:null,verdict:"Unresolved"}))
    say("")
  }
  async function lookup(){
    if(!id||busy)return
    if(source?.title&&source.provider==="Crossref"&&!source.imported){
      set(d=>({...d,record:{doi:id,title:source.title,year:source.publicationYear,via:"Crossref search record",date:source.retrieved}}))
      say("DOI matched a Crossref search record.")
      return
    }
    const controller=new AbortController()
    active.current=controller
    const timer=setTimeout(()=>controller.abort(),12000)
    wait(true)
    say("Checking Crossref…")
    try{
      const res=await fetch("https://api.crossref.org/works/"+encodeURIComponent(id),{credentials:"omit",referrerPolicy:"no-referrer",signal:controller.signal})
      if(!res.ok)throw Error()
      const record=parseWork(id,await res.json())
      set(d=>({...d,record}))
      say("DOI matched a Crossref record.")
    }catch{
      say("DOI unconfirmed. Retry or search for the publication above and check the DOI again. A failed lookup does not prove a citation is false.")
    }finally{
      clearTimeout(timer)
      wait(false)
    }
  }
  function field(k:"title"|"year"|"claim"|"locator"|"evidence"|"notes",label:string,lines=1){
    return <label>{label}<textarea rows={lines} maxLength={k==="year"?4:12000} value={draft[k]} onChange={ev=>set({...draft,[k]:ev.target.value,verdict:k==="notes"?draft.verdict:"Unresolved"})}/></label>
  }
  function download(){
    const url=URL.createObjectURL(new Blob([output],{type:"text/plain;charset=utf-8"}))
    const a=document.createElement("a")
    a.href=url
    a.download="Paperpilot-research-report.txt"
    a.click()
    setTimeout(()=>URL.revokeObjectURL(url),30000)
  }
  const ready=Boolean(draft.claim.trim()&&draft.evidence.trim()&&draft.locator.trim()&&draft.record)
  return <section className="novelty11" aria-label="Citation and claim review">
    <h3>Citation and claim review</h3>
    <p>Check one public DOI at a time. Check DOI uses a matching search record or sends only the DOI to Crossref. Claims, excerpts and notes stay in this tab until cleared or reloaded.</p>
    {!!ids.length&&<label>Manuscript DOI candidates (first 50, check punctuation)
      <select disabled={busy} value="" onChange={e=>choose(e.target.value)}><option value="">Select DOI</option>{ids.map(v=><option key={v}>{v}</option>)}</select></label>}
    {sources.some(s=>s.doi)&&<label>Use a publication from the shortlist or search
      <select disabled={busy} value="" onChange={e=>choose(e.target.value)}><option value="">Select publication</option>{sources.map((s,i)=>s.doi&&<option key={i} value={s.doi}>{s.imported?"Imported · ":""}{s.title}</option>)}</select></label>}
    <label>Public DOI<textarea rows={1} disabled={busy} value={draft.id} placeholder="10.1038/171737a0" onChange={e=>choose(e.target.value)}/></label>
    {source?.imported&&!draft.record&&<small>Imported DOI. Check DOI sends this identifier to Crossref for independent verification.</small>}
    {draft.id&&!id&&<small>Enter a supported DOI without spaces, query parameters or extra text.</small>}
    <button className="button button-primary" disabled={!id||busy||!!draft.record} onClick={lookup}>Check DOI</button>
    <p role="status">{status}</p>
    {draft.record&&<article><strong>{draft.record.title}</strong>{draft.record.year??"Year unavailable"}<a href={"https://doi.org/"+id} target="_blank" rel="noreferrer">Open publication</a></article>}
    {field("title","Title as cited")}
    {field("year","Year as cited")}
    {field("claim","Claim to check",2)}
    {source?.abstract&&<button className="button" disabled={!!draft.evidence||!!draft.locator} onClick={()=>set({...draft,evidence:source.abstract??"",locator:"Crossref abstract",verdict:"Unresolved"})}>Use search abstract as evidence</button>}
    {field("evidence","Source excerpt",3)}
    {field("locator","Page or section")}
    <article aria-live="polite"><strong>Review checks</strong>
    {warnings.length?<ul>{warnings.map(w=><li key={w}>{w}</li>)}</ul>:"Title and year match. No simple text warnings."}
    <small>Number and negation checks cannot establish truth. Read the source in context before assigning a verdict.</small></article>
    <label>Your assessment<select value={draft.verdict} onChange={e=>set({...draft,verdict:e.target.value})}>
      <option>Unresolved</option>{["Supported","Contradicted","Insufficient evidence"].map(v=><option key={v} disabled={!ready}>{v}</option>)}</select></label>
    {!ready&&<small>A verdict requires a matched DOI, claim, excerpt and location. Incomplete entries can remain unresolved.</small>}
    {field("notes","Review notes",2)}
    <div className="n-actions"><button className="button button-primary" disabled={busy||!(id||draft.claim.trim()||draft.title.trim())||!!(draft.id&&!id)} onClick={()=>{save([...rows,{...draft,id}]);set(blank);say("Entry added to the report.")}}>Add to report</button>
    <button className="button" disabled={busy} onClick={()=>{set(blank);say("")}}>Clear draft</button></div>
    <h4 id="paper-report" tabIndex={-1}>Research report ({rows.length})</h4>
    {!rows.length&&<p>Add a claim or citation above to preview and download a report.</p>}
    {!!rows.length&&<>
      <small>Includes the current question and added entries, including private excerpts. Keep the downloaded file private.</small>
      {rows.map((r,i)=><div className="n-actions" key={i}><span>{i+1}. {(r.claim||r.title||r.id).slice(0,70)} · {r.verdict}</span><button className="button" onClick={()=>save(rows.filter((_,j)=>i!==j))}>Remove entry {i+1}</button></div>)}
      <details><summary>Preview report</summary><div style={{whiteSpace:"pre-wrap"}}>{output}</div></details>
      <button className="button button-primary" onClick={download}>Download research report</button>
    </>}
  </section>
}
