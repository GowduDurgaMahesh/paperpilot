import CitationBuilder from "./CitationBuilder"
import ReferenceReview from "./ReferenceReview"
import RisImport from "./RisImport"
import {exportList, keyFor, publicLink, type Reference} from "./references"
import "./novelty.css"

function download(items:Reference[],format:"ris"|"txt"|"bib"){
  const blob=new Blob([exportList(items,format)],{type:"text/plain;charset=utf-8"})
  const url=URL.createObjectURL(blob)
  const anchor=document.createElement("a")
  anchor.href=url
  anchor.download="Paperpilot-references."+format
  anchor.click()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}

export default function ReferenceList({items,change}:{items:Reference[];change:(items:Reference[])=>void}){
  return <section id="paper-references" tabIndex={-1} className="novelty11" aria-label="Reference shortlist">
    <h3 aria-live="polite">Reference shortlist ({items.length}/50)</h3>
    <p>Keep sources across searches in this tab. Download RIS to restore later, before reloading, signing out or starting a new paper.</p>
    <RisImport items={items} change={change}/>
    {!items.length?<small>Choose “Add to shortlist” on a search result. Shortlisted DOIs will also appear in citation review.</small>:<>
      <div className="n-actions">
        <button className="button button-primary" onClick={()=>download(items,"ris")}>Download RIS</button>
        <button className="button button-secondary" onClick={()=>download(items,"txt")}>Download text list</button>
        <button type="button" className="button button-secondary" onClick={()=>download(items,"bib")}>Download BibTeX</button>
        <button className="button button-secondary" onClick={()=>{
          if(window.confirm("Clear all shortlisted references? Entries already added to the evidence report will stay there."))change([])
        }}>Clear shortlist</button>
      </div>
      <small>Draft metadata only. RIS uses generic records. BibTeX uses @misc and preserves author names as written. Verify source types, names and missing fields before submitting. Search returns up to 30 authors per source. Exports exclude abstracts and your notes.</small>
      {items.length>=50&&<p role="status">Shortlist full. Remove a source to add another.</p>}
      <CitationBuilder items={items}/>
      <details><summary>Preview BibTeX</summary>
        <pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",maxHeight:320,overflowY:"auto"}}>{exportList(items,"bib")||"Select a reference for export."}</pre>
      </details>
      <details><summary>Preview text list</summary><p style={{whiteSpace:"pre-wrap"}}>{exportList(items,"txt")}</p></details>
      {items.some(item=>item.imported)&&<small>Open Manage shortlisted sources to compare imported references with Crossref before exporting.</small>}
      <details><summary>Manage shortlisted sources</summary>
      {items.map((item,i)=><article key={keyFor(item)}>
        <strong>{i+1}. {item.title}</strong>
        {item.imported&&<ReferenceReview item={item} update={value=>change(items.map(entry=>entry===item?value:entry))}/>}
        <small>{[item.authors[0],item.publicationYear,item.journal].filter(Boolean).join(" · ")}</small>
        <div className="n-actions">
          {publicLink(item)&&<a target="_blank" rel="noreferrer" href={publicLink(item)}>{item.imported&&!item.doi?"Open external link · "+new URL(publicLink(item)).hostname:"Open source"}</a>}
          <button className="button button-secondary" onClick={()=>change(items.filter((_,j)=>j!==i))}>Remove reference {i+1}</button>
        </div>
      </article>)}
      </details>
    </>}
  </section>
}
