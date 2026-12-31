import {useState} from "react";
import {screen,type Batch,type Decision} from "./novelty";
import "./novelty.css";

type Props={current:Batch|null;question:string};
const blank={status:"Unread",note:""};
const statuses=["Unread","Same question addressed","Partial coverage","Different scope","Full text unavailable"];
export default function NoveltyPanel({current,question}:Props){
 const [claim,setClaim]=useState("");
 const [terms,setTerms]=useState("");
 const [batches,setBatches]=useState<Batch[]>([]);
 const [report,setReport]=useState<ReturnType<typeof screen>|null>(null);
 const [notes,setNotes]=useState(new Map<string,Decision>());
 const [error,setError]=useState("");
 const [page,setPage]=useState(0);
 const [filter,setFilter]=useState("All records");
 const included=current&&batches.some(b=>b.query.toLowerCase()===current.query.toLowerCase());
 function reset(){
   setReport(null);setError("");setPage(0);setFilter("All records");setNotes(new Map());
 }
 function run(){
   try{setReport(screen(terms,batches));setError("");}
   catch(e){setError(e instanceof Error?e.message:"Review the search and concept list.");}
 }
 function decide(id:string,d:Decision){
   setNotes(old=>new Map(old).set(id,d));
 }
 const rows=report?.rows??[];
 const checked=rows.filter(r=>{
   const n=notes.get(r.id);
   return n&&statuses.slice(1,4).includes(n.status)&&n.note.trim();
 });
 const prior=checked.filter(r=>notes.get(r.id)?.status===statuses[1]);
 const shown=rows.filter(r=>filter==="All records"||
   (filter==="All concepts"&&r.count===report?.coverage.length)||
   (filter==="Missing abstract"&&!r.paper.abstract?.trim()));
 const size=5;
 return <section className="novelty11" aria-label="Novelty and literature gaps">
  <h3>Novelty and literature gaps</h3>
  <p>Search public keywords above, then include relevant searches. Compare a research question with titles and available abstracts. Your question, concepts and notes stay in this tab and disappear on reload.</p>
  {!report&&<>
   <div className="n-actions">
    <button className="button button-secondary" disabled={!current?.sources.length||!!included||batches.length>=5}
      onClick={()=>{if(current){setBatches([...batches,current]);setError("");}}}>{included?"Search included":"Include current search"}</button>
    <small>{batches.length} of 5 searches included · Up to 10 records each</small>
   </div>
   {current&&<small>Current search “{current.query}” · {current.sources.length} records</small>}
  </>}
  {batches.length>0&&<ul>{batches.map(b=><li key={b.query}>
    <strong>{b.query}</strong> · {b.sources.length} records · Crossref · {b.retrieved}{" "}
    {!report&&<button className="button button-secondary" onClick={()=>{setBatches(batches.filter(x=>x!==b));setError("");}}>Remove search</button>}
  </li>)}</ul>}
  {!report&&<>
   <label>Proposed contribution or question<textarea autoComplete="off" spellCheck={false} rows={2} maxLength={1000} value={claim} onChange={e=>setClaim(e.target.value)} placeholder="How does signage affect wayfinding in public libraries?"/></label>
   {question.trim()&&<button className="button button-secondary" onClick={()=>setClaim(question)}>Use my research question</button>}
   <label>Concepts to compare<textarea autoComplete="off" spellCheck={false} rows={4} maxLength={600} value={terms} onChange={e=>{setTerms(e.target.value);setError("");}} placeholder={"wayfinding | navigation\npublic library | public libraries\nsignage"}/></label>
   <p>Enter two to five concepts, one per line. Separate synonyms with |. Only these terms drive matching. Include spelling variants and plurals where useful.</p>
   <button className="button button-primary" disabled={!claim.trim()||!terms.trim()||!batches.length} onClick={run}>Compare literature</button>
  </>}
  {error&&<p role="alert">{error}</p>}
  {report&&<>
   <div className="n-summary" role="status">
    <strong>{claim}</strong>
    <h4>{report.complete} of {rows.length} records mention every concept</h4>
    <p>{report.together} include all concepts in the same abstract. {report.missing} lack abstracts. {report.duplicates} duplicate records removed.</p>
    <p>{report.together?"Read the closest papers first. Compare their methods, population and outcomes with your proposed contribution.":report.complete?"Title matches need full-text checks. Read the linked papers before claiming a gap.":"No combined match in this sample. Try synonyms and broader searches before proposing a gap."}</p>
   </div>
   <table><caption>Concept coverage by record</caption><thead><tr><th>Concept</th><th>Title or abstract</th><th>Abstract</th></tr></thead>
    <tbody>{report.coverage.map(c=><tr key={c.label}><th>{c.label}</th><td>{c.found}</td><td>{c.abstracts}</td></tr>)}</tbody>
   </table>
   <p>Exact word sequences ignore punctuation and case. Abstracts are limited to 20,000 characters. A mention does not establish a finding. Missing matches cannot prove novelty. This report uses only the included searches.</p>
   <div className="n-summary">
    <strong>Full-text review · {checked.length} of {rows.length} documented</strong>
    <p>{prior.length?prior.length+" of your documented reviews identify prior work on the same question. Explain how your contribution differs.":checked.length===rows.length?"Your notes identify no directly equivalent work in this sample. Check additional databases and references.":"Review the original sources and record page or section evidence. Unavailable papers remain unresolved."}</p>
    <small>Assessments are yours. Paperpilot does not retrieve or verify full texts. Check access and licence terms before reuse.</small>
   </div>
   <label>Show records<select value={filter} onChange={e=>{setFilter(e.target.value);setPage(0);}}>{["All records","All concepts","Missing abstract"].map(x=><option key={x}>{x}</option>)}</select></label>
   {!shown.length&&<p>No records match this filter.</p>}
   {shown.slice(size*page,size*page+size).map(row=>{
    const p=row.paper,n=notes.get(row.id)??blank;
    return <article key={row.id}>
     <small>{row.count} of {report.coverage.length} concepts · {p.publicationYear??"Year unavailable"} · {p.abstract?.trim()?"Abstract available":"Title only"}</small>
     <h4>{p.title}</h4>
     <small>Found via {row.queries.join(" · ")}</small>
     {p.url.startsWith("https://")&&<a href={p.url} target="_blank" rel="noopener noreferrer">{p.doi?"DOI "+p.doi:"Open publication record"} ↗</a>}
     {row.hits.map((hit,i)=><div key={i}><strong>{report.coverage[i]!.label}</strong>
      {hit?<><small> · {hit.field}</small><blockquote>{hit.before}<mark>{hit.match}</mark>{hit.after}</blockquote></>:<small> · No term found in checked text</small>}</div>)}
     <label>Full-text assessment<select value={n.status} onChange={e=>decide(row.id,{...n,status:e.target.value})}>{statuses.map(s=><option key={s}>{s}</option>)}</select></label>
     <label>Evidence and differences<textarea rows={2} autoComplete="off" spellCheck={false} maxLength={1000} value={n.note} onChange={e=>decide(row.id,{...n,note:e.target.value})} placeholder="Record page, section and how the research differs."/></label>
    </article>;
   })}
   {shown.length>size&&<div className="n-actions">
    <button className="button button-secondary" disabled={page===0} onClick={()=>setPage(page-1)}>Previous records</button>
    <span>{page+1} / {Math.ceil(shown.length/size)}</span>
    <button className="button button-secondary" disabled={(page+1)*size>=shown.length} onClick={()=>setPage(page+1)}>Next records</button>
   </div>}
   <button className="button button-secondary" onClick={()=>{if(!notes.size||window.confirm("Edit the review scope and clear all assessments and notes?"))reset();}}>Edit review scope</button>
  </>}
  <button className="button button-secondary" onClick={()=>{if(notes.size&&!window.confirm("Clear this literature review and its notes?"))return;reset();setClaim("");setTerms("");setBatches([]);}}>Clear literature review</button>
 </section>;
}
