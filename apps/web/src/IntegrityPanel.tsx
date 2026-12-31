import {useRef,useState} from "react";
import {inspectDraft,maxChars,rules,type Finding} from "./integrity";
import "./integrity.css";

export default function IntegrityPanel({documentText}:{documentText:string}){
 const field=useRef<HTMLTextAreaElement>(null);
 const [text,setText]=useState("");
 const [report,setReport]=useState<ReturnType<typeof inspectDraft>|null>(null);
 const [error,setError]=useState("");
 const [reviewed,setReviewed]=useState<number[]>([]);
 const [page,setPage]=useState(0);
 const [tool,setTool]=useState(""),[purpose,setPurpose]=useState(""),[verification,setVerification]=useState("");
 const [build,setBuild]=useState(false);
 function change(value:string){
   setText(value);setError("");setReport(null);setReviewed([]);setPage(0);setBuild(false);
 }
 function analyze(){
   change(text);
   try{setReport(inspectDraft(text));}
   catch(e){setError(e instanceof Error&&e.constructor===Error?e.message:"This browser could not split the sentences. Try an updated browser.");}
 }
 function mark(id:number){
   setReviewed(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id]);
 }
 function locate(f:Finding){
   const node=field.current;
   if(!node)return;
   node.focus();node.setSelectionRange(f.start,f.end);node.scrollIntoView({block:"center"});
 }
 const list=report?.findings??[];
 const size=6;
 return <section className="text-panel integrity10" aria-label="Writing and research integrity">
  <div className="text-panel-heading"><div><h3>Writing and research integrity</h3>
   <p>Review claims, repeated wording and possible leftovers from AI editing.</p></div></div>
  <div className="integrity-body">
   <p>This English-language checklist runs in your browser. It cannot determine who wrote a passage. Quotations and intentional repetition can trigger a flag. Source overlap is checked separately.</p>
   <label htmlFor="integrity-input">Passage to review</label>
   <textarea id="integrity-input" ref={field} autoComplete="off" spellCheck={false} rows={5} maxLength={maxChars} value={text} onChange={e=>change(e.target.value)} placeholder="Paste your draft or use text from an extracted document."/>
   <small>{text.length.toLocaleString()} / 50,000 characters · Edits here leave saved projects unchanged.</small>
   <div className="integrity-actions">
    {documentText&&<button className="button button-secondary" onClick={()=>change(documentText.slice(0,maxChars))}>{documentText.length>maxChars?"Use first 50,000 characters":"Use manuscript for review"}</button>}
    <button className="button button-primary" disabled={!text.trim()} onClick={analyze}>Review writing</button>
    <button className="button button-secondary" onClick={()=>{change("");setTool("");setPurpose("");setVerification("");}}>Clear review</button>
   </div>
   {error&&<p role="alert">{error}</p>}
   {report&&<>
    <div className="integrity-summary" role="status">
      <strong>{list.length?reviewed.length+" of "+list.length+" flags reviewed":"No matching patterns found"}</strong>
      <p>{report.sentences} sentences checked · {report.words} words{report.excluded?" · Reference section excluded":""}</p>
      {!!list.length&&<progress aria-label="Review progress" value={reviewed.length} max={list.length}/>}
    </div>
    <p>Check each item in context. The rules look for wording and citation markers within individual sentences. They cannot verify facts, authorship or whether a citation supports a claim.</p>
    {list.slice(page*size,page*size+size).map((f,i)=>{
      const id=page*size+i;
      const [title,action]=rules[f.rule];
      const end=Math.min(f.end,f.start+240);
      return <article key={id} className={reviewed.includes(id)?"reviewed":""}>
       <small>Sentence {f.sentence}{f.previous?" · First occurrence in sentence "+f.previous:""}</small>
       <h4>{title}</h4>
       <blockquote>{f.start>65?"…":""}{text.slice(Math.max(0,f.start-65),f.start)}<mark>{text.slice(f.start,end)}</mark>{f.end>end?"…":text.slice(end,end+65)+(text.length>end+65?"…":"")}</blockquote>
       <p>{action}</p>
       <div className="integrity-actions">
         <button className="button button-secondary" onClick={()=>locate(f)}>Select passage</button>
         <label><input type="checkbox" checked={reviewed.includes(id)} onChange={()=>mark(id)}/> Reviewed</label>
       </div>
      </article>;
    })}
    {list.length>size&&<div className="integrity-actions">
      <button className="button button-secondary" disabled={!page} onClick={()=>setPage(page-1)}>Previous flags</button>
      <span>Page {page+1} of {Math.ceil(list.length/size)}</span>
      <button className="button button-secondary" disabled={(page+1)*size>=list.length} onClick={()=>setPage(page+1)}>Next flags</button>
    </div>}
   </>}
   <details>
    <summary>Draft an AI-use disclosure</summary>
    <p>Complete this only if you used an AI tool. Describe your actual use and follow your institution’s disclosure policy.</p>
    <label>Tool and version<input maxLength={150} autoComplete="off" value={tool} onChange={e=>{setTool(e.target.value);setBuild(false);}}/></label>
    <label>What you used it for<input maxLength={500} autoComplete="off" placeholder="e.g. improve the grammar of the introduction" value={purpose} onChange={e=>{setPurpose(e.target.value);setBuild(false);}}/></label>
    <label>What you checked yourself<textarea rows={2} maxLength={800} autoComplete="off" value={verification} onChange={e=>{setVerification(e.target.value);setBuild(false);}}/></label>
    <button className="button button-secondary" disabled={!tool.trim()||!purpose.trim()||!verification.trim()} onClick={()=>setBuild(true)}>Draft disclosure</button>
    {build&&<blockquote role="status">I used {tool.trim()} to {purpose.trim().replace(/[.]+$/,"")}. {verification.trim()}</blockquote>}
   </details>
  </div>
 </section>;
}
