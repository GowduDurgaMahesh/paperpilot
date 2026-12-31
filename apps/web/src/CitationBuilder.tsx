import {useState} from "react"
import {citationRows,citeCommand,type Reference} from "./references"

export default function CitationBuilder({items,matched=false}:{items:Reference[];matched?:boolean}){
  const rows=citationRows(items)
  if(!rows.length)return null
  const scope=matched?"matched bibliography":"shortlist"
  return <details>
    <summary>Build a LaTeX citation from the {scope}</summary>
    <small>Choose sources for one citation. Use the BibTeX download from this section. Changing the list or its order clears these choices.</small>
    <Choices key={JSON.stringify(rows.map(row=>row.key))} rows={rows}/>
  </details>
}

function Choices({rows}:{rows:ReturnType<typeof citationRows>}){
  const [selected,setSelected]=useState<string[]>([])
  const command=citeCommand(rows,selected)
  return <article>
    <div style={{maxHeight:320,overflowY:"auto"}}>
      {rows.map(({item,key})=><label key={key} style={{display:"flex",alignItems:"baseline",padding:"6px 0"}}>
        <input type="checkbox" style={{width:18,flexShrink:0}} checked={selected.includes(key)}
          onChange={event=>setSelected(event.target.checked?[...selected,key]:selected.filter(k=>k!==key))}/>
        <span>{item.title}<br/><small>{[item.authors[0],item.publicationYear,item.doi,key].filter(Boolean).join(" · ")}</small></span>
      </label>)}
    </div>
    <div className="n-actions">
      <button type="button" className="button button-secondary" disabled={selected.length===rows.length}
        onClick={()=>setSelected(rows.map(row=>row.key))}>Select all sources</button>
      <button type="button" className="button button-secondary" disabled={!selected.length}
        onClick={()=>setSelected([])}>Clear citation choices</button>
    </div>
    {command?<CopyCommand key={command} command={command}/>:<small>Select at least one source to generate a command.</small>}
  </article>
}

function CopyCommand({command}:{command:string}){
  const [status,setStatus]=useState("")
  async function copy(){
    try{
      await navigator.clipboard.writeText(command)
      setStatus("Citation copied.")
    }catch{
      setStatus("Clipboard unavailable. Select the command above and copy it manually.")
    }
  }
  return <>
    <label>LaTeX citation command<textarea rows={2} readOnly value={command} onFocus={e=>e.currentTarget.select()}/></label>
    <div className="n-actions">
      <button type="button" className="button button-primary" onClick={copy}>Copy citation</button>
      <span role="status">{status}</span>
    </div>
  </>
}
