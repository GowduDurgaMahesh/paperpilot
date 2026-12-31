import {useState,useEffect,useRef,useMemo} from "react"
import {audit,auditReport,matchedReferences} from "./doiAudit"
import {readMatch} from "./compareReference"
import {exportList,type Reference} from "./references"
import "./novelty.css"

function Lookup({id,full,add}:{id:string;full:boolean;add:(item:Reference)=>void}){
  const [source,setSource]=useState<Reference|null>(null)
  const [busy,wait]=useState(false)
  const [error,say]=useState("")
  const pending=useRef<AbortController|null>(null)
  useEffect(()=>()=>pending.current?.abort(),[])
  async function lookup(){
    const controller=new AbortController()
    pending.current=controller
    const timer=setTimeout(()=>controller.abort(),12000)
    wait(true)
    say("")
    try{
      const response=await fetch("https://api.crossref.org/works/"+encodeURIComponent(id),{
        credentials:"omit",referrerPolicy:"no-referrer",signal:controller.signal
      })
      if(!response.ok)throw Error()
      const {date,...record}=readMatch(id,await response.json())
      setSource({...record,retrieved:date,provider:"Crossref",abstract:null,url:"https://doi.org/"+id})
    }catch{
      say("Lookup unavailable or DOI unconfirmed. Check the identifier or retry.")
    }finally{clearTimeout(timer);wait(false)}
  }
  if(full)return <small>Shortlist full. Remove a reference to make room.</small>
  if(source)return <article>
    <strong>{source.title}</strong>
    <small>{[source.authors[0],source.journal,source.publicationYear].filter(Boolean).join(" · ")}</small>
    <a href={source.url} target="_blank" rel="noreferrer">Check publication</a>
    <button type="button" className="button button-primary" onClick={()=>add(source)}>Add reviewed source</button>
  </article>
  return <>
    <button type="button" className="button button-secondary" disabled={busy} onClick={lookup}>{busy?"Looking up…":"Look up DOI"}</button>
    {error&&<span role="status">{error}</span>}
  </>
}

function download(report:string,filename="Paperpilot-DOI-comparison.txt"){
  const url=URL.createObjectURL(new Blob([report],{type:"text/plain;charset=utf-8"}))
  const a=document.createElement("a")
  a.href=url
  a.download=filename
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}

function Bibliography({result,items}:{result:ReturnType<typeof audit>;items:Reference[]}){
  const ordered=matchedReferences(result,items)
  const [omitted,omit]=useState<string[]>([])
  const selected=ordered.filter((_,index)=>!omitted.includes(result.matched[index]!.id))
  if(!ordered.length)return <small>Match a DOI to a shortlisted source to export a bibliography.</small>
  return <article>
    <h4>Matched bibliography</h4>
    <small>Draft references follow the first appearance of each DOI in the checked text. This order may differ from citation numbers. Verify imported metadata before submission.</small>
    <p role="status">{selected.length} of {ordered.length} matches selected · {items.length-ordered.length} unmatched shortlist entries excluded · {result.missing.length} DOIs missing from shortlist</p>
    <details>
      <summary>Choose references for export</summary>
      <small>Included by default. Changing selection leaves your shortlist and comparison unchanged.</small>
      {result.matched.map((row,i)=><label key={row.id} style={{display:"flex",alignItems:"baseline"}}>
        <input type="checkbox" style={{width:18,flexShrink:0}} checked={!omitted.includes(row.id)}
          onChange={event=>omit(event.target.checked?omitted.filter(id=>id!==row.id):[...omitted,row.id])}/>
        <span>{row.title} · Line {row.locations[0]}{ordered[i]?.imported?" · RIS import":""}<br/><small>{row.id}</small></span>
      </label>)}
    </details>
    <details><summary>Preview matched bibliography</summary>
      <p style={{whiteSpace:"pre-wrap"}}>{exportList(selected,"txt")||"Select a reference for export."}</p>
    </details>
    <div className="n-actions">
      <button className="button button-primary" type="button" disabled={!selected.length} onClick={()=>download(exportList(selected,"txt"),"Paperpilot-matched.txt")}>Download matched text</button>
      <button className="button button-secondary" type="button" disabled={!selected.length} onClick={()=>download(exportList(selected,"ris"),"Paperpilot-matched.ris")}>Download matched RIS</button>
    </div>
  </article>
}

export default function DoiAudit({documentText,items,change}:{documentText:string;items:Reference[];change:(items:Reference[])=>void}){
  const [input,setInput]=useState("")
  const [checked,setChecked]=useState(false)
  const [error,say]=useState("")
  function edit(value:string){
    setChecked(false)
    say("")
    setInput(value)
  }
  function scan(){
    try{
      audit(input,items)
      setChecked(true)
    }catch(e){say(e instanceof Error?e.message:"Unable to compare this text.")}
  }
  const result=useMemo(()=>checked?audit(input,items):null,[checked,input,items])
  return <section className="novelty11" tabIndex={-1} id="paper-doi-audit" aria-label="DOI comparison">
    <h3>Compare DOIs with your shortlist</h3>
    <p>Check a bibliography or manuscript in this tab. Only “Look up DOI” sends the selected public identifier to Crossref. Review each result before adding it.</p>
    {documentText&&<button type="button" className="button button-secondary" disabled={!!input} onClick={()=>edit(documentText)}>Use extracted manuscript</button>}
    <label>Text to check for DOIs<textarea rows={4} value={input} onChange={e=>edit(e.target.value)}/></label>
    <small>{input.length.toLocaleString()} / 200,000 characters · Up to 500 distinct DOIs. Broken lines, uncommon punctuation and unsupported formats can affect matches.</small>
    <div className="n-actions">
      <button type="button" className="button button-primary" disabled={!input.trim()} onClick={scan}>Compare DOIs</button>
      <button type="button" className="button button-secondary" onClick={()=>edit("")}>Clear DOI check</button>
    </div>
    {error&&<p role="alert">{error}</p>}
    {result&&<>
      <p role="status">{result.matched.length} matched · {result.missing.length} missing from shortlist · {result.repeated.length} repeated in text · {result.skipped} unsupported candidates skipped</p>
      {!result.matched.length&&!result.missing.length&&<strong>No supported DOIs found. Check the text manually.</strong>}
      <small>Line numbers refer to the text above. Repeated mentions can be intentional. Matches only confirm the same identifier appears in both lists.</small>
      {result.missing.length>0&&<><h4>Missing from shortlist</h4>
        <div style={{maxHeight:420,overflowY:"auto"}}>
          {result.missing.map(row=><article key={row.id}>
            <strong>{row.id}</strong><small>Lines {row.locations.join(", ")}</small>
            <Lookup id={row.id} full={items.length>=50} add={item=>change([...items,item])}/>
          </article>)}
        </div></>}
      <Bibliography result={result} items={items}/>
      <details><summary>Repeated in text ({result.repeated.length})</summary>
        {result.repeated.map(r=><p key={r.id}>{r.id} · Lines {r.locations.join(", ")}</p>)}
      </details>
      <details><summary>Matched references ({result.matched.length})</summary>
        {result.matched.map(r=><p key={r.id}>{r.title} · {r.id} · Lines {r.locations.join(", ")}</p>)}
      </details>
      <details><summary>Shortlist DOIs absent from this text ({result.absent.length})</summary>
        {result.absent.map(r=><p key={r.id}>{r.title} · {r.id}</p>)}
      </details>
      <details><summary>Shortlisted sources without a comparable DOI ({result.unsupported.length})</summary>
        {result.unsupported.map((r,i)=><p key={i}>{r.title}</p>)}
      </details>
      <button type="button" className="button button-secondary" onClick={()=>download(auditReport(result))}>Download DOI comparison</button>
    </>}
  </section>
}