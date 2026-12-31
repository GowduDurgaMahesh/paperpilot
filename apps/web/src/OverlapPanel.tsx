import {useEffect,useState} from "react";
import {compare,limit,type Source} from "./overlap";
import "./overlap.css";

type Props={documentText:string;abstracts:Source[];retrieved:string};
export default function OverlapPanel({documentText,abstracts,retrieved}:Props){
 const [draft,setDraft]=useState(""),[passage,setPassage]=useState(""),[label,setLabel]=useState("");
 const [result,setResult]=useState<ReturnType<typeof compare>|null>(null);
 const [error,setError]=useState("");
 const [useResults,setUseResults]=useState(true);
 function reset(){setResult(null);setError("");}
 useEffect(()=>{reset();},[retrieved,documentText]);
 function check(){
   reset();
   const sources=useResults?[...abstracts]:[];
   if(passage.trim())sources.push({text:passage,title:label.trim()||"Supplied passage",doi:null});
   try{setResult(compare(draft,sources));}catch(e){setError(e instanceof Error?e.message:"Please retry.");}
 }
 const findings=result?.reports.filter(r=>r.total>0)??[];
 return <section className="overlap9" aria-label="Source overlap">
  <h3>Source overlap</h3>
  <p>Check a draft against the abstracts returned above or a reference you provide. Comparison runs in this tab. Neither text box below is sent to a search service.</p>
  <label>Draft passage<textarea rows={4} maxLength={limit} value={draft} spellCheck={false} autoComplete="off" onChange={e=>{reset();setDraft(e.target.value);}}/></label>
  <small>{draft.length.toLocaleString()} / 50,000 characters</small>
  {documentText&&<button className="button button-secondary" onClick={()=>{reset();setDraft(documentText.slice(0,limit));}}>{documentText.length>limit?"Use first 50,000 manuscript characters":"Use extracted manuscript"}</button>}
  {abstracts.length>0&&<label className="scope"><input type="checkbox" checked={useResults} onChange={e=>{reset();setUseResults(e.target.checked);}}/> Include available Crossref abstracts from {abstracts.length} results retrieved {retrieved}</label>}
  <label>Reference passage<textarea rows={3} maxLength={limit} value={passage} spellCheck={false} autoComplete="off" placeholder="Paste text you have permission to use." onChange={e=>{reset();setPassage(e.target.value);}}/></label>
  {passage&&<label>Source title or DOI (optional)<input maxLength={200} value={label} onChange={e=>{reset();setLabel(e.target.value);}}/></label>}
  <p>Matches require eight consecutive words, ignoring case and punctuation. Quotes, references and common phrases can match. This check cannot establish plagiarism or AI authorship, detect paraphrases or search the whole web.</p>
  <div className="actions9">
   <button className="button button-primary" disabled={!draft.trim()||(!passage.trim()&&(!useResults||!abstracts.length))} onClick={check}>Compare passages</button>
   <button className="button button-secondary" onClick={()=>{reset();setDraft("");setPassage("");setLabel("");}}>Clear comparison</button>
  </div>
  {error&&<p role="alert">{error}</p>}
  {result&&<div className="report9">
   <h3 role="status">{result.matched} of {result.words} draft words matched</h3>
   <p>{result.reports.length} sources checked · {result.skipped} missing or too short · {findings.length} with matches. Overlapping words count once.</p>
   {findings.length===0?<p>No matching sequence found in these sources. Other publications and shorter passages remain unchecked.</p>:<p>Check the wording against the original. Quote and cite exact language, or rewrite it in your own words with attribution.</p>}
   {result.reports.map((r,i)=><details key={i} open={r.total>0}>
    <summary>{r.title} · {r.total} matching passages</summary>
    <p>{r.words} source words checked{r.truncated?" · limited to the first 50,000 characters":""}</p>
    {r.doi&&<a href={"https://doi.org/"+encodeURI(r.doi)} target="_blank" rel="noopener noreferrer">DOI {r.doi}</a>}
    {r.total>5&&<small>Showing the five longest matches.</small>}
    {r.examples.map(h=><article key={h.position}>
      <strong>{h.count} consecutive words</strong>
      <small>Draft · word {h.position}</small><blockquote>{h.draft}</blockquote>
      <small>Source · word {h.sourcePosition}</small><blockquote>{h.source}</blockquote>
    </article>)}
   </details>)}
   <small>Excerpts display up to 400 characters. Abstract availability does not establish reuse rights. Check the publisher’s licence before reuse.</small>
  </div>}
 </section>;
}
