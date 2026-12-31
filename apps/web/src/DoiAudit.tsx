import CitationBuilder from "./CitationBuilder"
import {useState,useEffect,useRef,useMemo} from "react"
import {audit,auditReport,matchedReferences,titleSuggestions,bibliographyRows,choosePassages,doiPosition} from "./doiAudit"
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

function Bibliography({result,items,input}:{input:string;result:ReturnType<typeof audit>;items:Reference[]}){
  const ordered=matchedReferences(result,items)
  const [omitted,omit]=useState<string[]>([])
  const [approved,approve]=useState<string[]>([])
  const [positions,setPositions]=useState<Record<string,number>>({})
  const candidates=useMemo(()=>titleSuggestions(input,items,result),[input,items,result])
  const suggestions=useMemo(()=>choosePassages(candidates,positions),[candidates,positions])
  function move(key:string,index:number){
    setPositions(previous=>({...previous,[key]:index}))
    approve(previous=>previous.filter(value=>value!==key))
  }
  const [doiChoices,setDoiChoices]=useState<Record<string,number>>({})
  const lines=useMemo(()=>input.split(/\r\n?|\n/),[input])
  const selected=bibliographyRows(result,items,suggestions,approved,omitted,doiChoices)
  const titleCount=suggestions.filter(row=>approved.includes(row.key)).length
  if(!ordered.length&&!suggestions.length)return <small>No shortlist match. Title review needs a full title of at least three words and 12 characters across up to three consecutive lines without a DOI.</small>
  return <article>
    <h4>Matched bibliography</h4>
    <small>Draft references follow the selected DOI mention or title passage. The first DOI mention is used by default. This order may differ from citation numbers. Verify imported metadata before submission.</small>
    <p role="status">{selected.length} selected for export · {titleCount} by title · {items.length-selected.length} shortlist entries excluded · {result.missing.length} DOIs missing from shortlist</p>
    {suggestions.length>0&&<>
      <h4>Review possible title matches ({suggestions.length})</h4>
      <small>Only full titles of at least three words and 12 characters across up to three consecutive lines without a DOI qualify. Check authors and dates before selecting. Selections affect the bibliography only. The DOI report stays unchanged.</small>
      {suggestions.map(row=><article key={row.key}><label style={{display:"flex",alignItems:"baseline"}}>
        <input type="checkbox" style={{width:18,flexShrink:0}} checked={approved.includes(row.key)}
          onChange={event=>approve(event.target.checked?[...approved,row.key]:approved.filter(key=>key!==row.key))}/>
        <span><strong>{row.item.title}</strong><br/>
          {[row.item.authors[0]||"Author unknown",row.item.publicationYear||"n.d.",row.item.journal,row.item.doi].filter(Boolean).join(" · ")}<br/>
          <small>{row.endLine===row.line?"Line "+row.line:"Lines "+row.line+"–"+row.endLine} · {row.yearNote}</small>
          {row.ambiguous&&<><br/><mark>Same title on multiple records. Check the edition.</mark></>}
        </span>
      </label>
      {row.occurrences>1&&<>
        <div className="n-actions">
          <button type="button" className="button button-secondary" disabled={row.index===0} onClick={()=>move(row.key,row.index-1)}>Previous passage</button>
          <span role="status">Passage {row.index+1} of {row.occurrences}</span>
          <button type="button" className="button button-secondary" disabled={row.index+1===row.occurrences} onClick={()=>move(row.key,row.index+1)}>Next passage</button>
        </div>
        <small>Changing passages clears this selection. Check the title again to include it once at the chosen position. Mentions on the same lines are grouped.</small>
      </>}
      <details open={row.occurrences>1}><summary>Review original text</summary>
        <blockquote style={{whiteSpace:"pre-wrap",maxHeight:220,overflow:"auto"}}>{row.context}</blockquote>
        <small>Only the reference metadata goes into the bibliography. Check that the lines belong to one entry.</small>
      </details></article>)}
    </>}
    {ordered.length>0&&<details>
      <summary>Choose DOI references for export</summary>
      <small>Included by default. Changing selection leaves your shortlist and comparison unchanged.</small>
      {result.matched.some(row=>row.locations.length>1)&&<>
        <p>Choose a mention to set the order in the preview and all three downloads. Only the reference metadata is exported.</p>
        <button className="button button-secondary" type="button"
          disabled={!result.matched.some(row=>doiPosition(row,doiChoices).index>0)}
          onClick={()=>setDoiChoices({})}>Reset to first DOI mentions</button>
      </>}
      {result.matched.map((row,i)=>{
        const {index,line,offset}=doiPosition(row,doiChoices)
        const original=lines[line-1]??""
        const end=offset+row.id.length
        const choose=(value:number)=>setDoiChoices(prev=>({...prev,[row.id]:value}))
        return <article key={row.id}><label style={{display:"flex",alignItems:"baseline"}}>
        <input type="checkbox" style={{width:18,flexShrink:0}} checked={!omitted.includes(row.id)}
          onChange={event=>omit(event.target.checked?omitted.filter(id=>id!==row.id):[...omitted,row.id])}/>
        <span>{row.title} · Line {line}{ordered[i]?.imported?" · RIS import":""}<br/><small>{row.id}</small></span>
      </label>
      {row.locations.length>1&&<>
        <div className="n-actions">
          <button type="button" className="button button-secondary" disabled={index===0} onClick={()=>choose(index-1)}>Previous DOI mention</button>
          <span role="status">Mention {index+1} of {row.locations.length} · Line {line}</span>
          <button type="button" className="button button-secondary" disabled={index+1>=row.locations.length} onClick={()=>choose(index+1)}>Next DOI mention</button>
        </div>
        <blockquote>{offset>96?"…":""}{original.slice(Math.max(0,offset-96),offset)}<mark>{original.slice(offset,end)}</mark>{original.slice(end,end+96)}{original.length>end+96?"…":""}</blockquote>
      </>}
      </article>})}
    </details>}
      <CitationBuilder items={selected} matched/>
      <details><summary>Preview matched BibTeX</summary>
        <pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",maxHeight:320,overflowY:"auto"}}>{exportList(selected,"bib")||"Select a reference for export."}</pre>
      </details>
    <small>BibTeX uses @misc and keeps names as written. Check entry types and author formatting before submission.</small>
    <details><summary>Preview matched bibliography</summary>
      <p style={{whiteSpace:"pre-wrap"}}>{exportList(selected,"txt")||"Select a reference for export."}</p>
    </details>
    <div className="n-actions">
      <button className="button button-primary" type="button" disabled={!selected.length} onClick={()=>download(exportList(selected,"txt"),"Paperpilot-matched.txt")}>Download matched text</button>
      <button className="button button-secondary" type="button" disabled={!selected.length} onClick={()=>download(exportList(selected,"ris"),"Paperpilot-matched.ris")}>Download matched RIS</button>
      <button className="button button-secondary" type="button" disabled={!selected.length} onClick={()=>download(exportList(selected,"bib"),"Paperpilot-matched.bib")}>Download matched BibTeX</button>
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
    <h3>Compare DOIs and titles with your shortlist</h3>
    <p>Check a bibliography or manuscript in this tab. Only “Look up DOI” sends the selected public identifier to Crossref. Review each result before adding it.</p>
    {documentText&&<button type="button" className="button button-secondary" disabled={!!input} onClick={()=>edit(documentText)}>Use extracted manuscript</button>}
    <label>Text to check for DOIs and titles<textarea rows={4} value={input} onChange={e=>edit(e.target.value)}/></label>
    <small>{input.length.toLocaleString()} / 200,000 characters · Up to 500 distinct DOIs. Broken lines, uncommon punctuation and unsupported formats can affect matches.</small>
    <div className="n-actions">
      <button type="button" className="button button-primary" disabled={!input.trim()} onClick={scan}>Compare DOIs and titles</button>
      <button type="button" className="button button-secondary" onClick={()=>edit("")}>Clear DOI check</button>
    </div>
    {error&&<p role="alert">{error}</p>}
    {result&&<>
      <p role="status">{result.matched.length} matched · {result.missing.length} missing from shortlist · {result.repeated.length} repeated in text · {result.skipped} unsupported candidates skipped</p>
      {!result.matched.length&&!result.missing.length&&<strong>No supported DOIs found. Check the text and any title suggestions below.</strong>}
      <small>Line numbers refer to the text above. Repeated mentions can be intentional. Matches only confirm the same identifier appears in both lists.</small>
      {result.missing.length>0&&<><h4>Missing from shortlist</h4>
        <div style={{maxHeight:420,overflowY:"auto"}}>
          {result.missing.map(row=><article key={row.id}>
            <strong>{row.id}</strong><small>Lines {row.locations.join(", ")}</small>
            <Lookup id={row.id} full={items.length>=50} add={item=>change([...items,item])}/>
          </article>)}
        </div></>}
      <Bibliography input={input} result={result} items={items}/>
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