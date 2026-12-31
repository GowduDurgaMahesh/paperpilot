import {useState} from "react"
import {additions,maxBytes,parseRis} from "./ris"
import {keyFor,type Reference} from "./references"

export default function RisImport({items,change}:{items:Reference[];change:(items:Reference[])=>void}){
  const [raw,write]=useState("")
  const [busy,wait]=useState(false)
  const [notice,say]=useState("")
  const [batch,preview]=useState<ReturnType<typeof parseRis>|null>(null)
  const [excluded,exclude]=useState<string[]>([])
  const {fresh,duplicates,space}=additions(items,batch?.records??[])
  const selected=fresh.filter(item=>!excluded.includes(keyFor(item)))

  function reset(value=""){
    write(value)
    preview(null)
    exclude([])
    say("")
  }
  function inspect(value:string){
    reset(value)
    try{
      const parsed=parseRis(value)
      const plan=additions(items,parsed.records)
      exclude(plan.fresh.slice(plan.space).map(keyFor))
      preview(parsed)
    }catch(error){
      say(error instanceof Error?error.message:"Could not read these references.")
    }
  }
  async function read(file:File){
    reset()
    if(file.size>maxBytes){say("File exceeds 1 MiB.");return}
    wait(true)
    try{inspect(await file.text())}
    catch{say("Unable to read this file. Paste RIS text instead.")}
    finally{wait(false)}
  }
  return <details>
    <summary style={{cursor:"pointer",fontWeight:600}}>Import RIS references</summary>
    <div className="novelty11">
      <p>Choose a UTF-8 RIS file (up to 1 MiB) or paste RIS text. Preview runs in this tab. Only bibliographic fields are restored. Imported records are unverified.</p>
      <label>Choose RIS file
        <input style={{maxWidth:"100%"}} type="file" accept=".ris" disabled={busy} onChange={event=>{
          const file=event.target.files?.[0]
          event.target.value=""
          if(file)void read(file)
        }}/>
      </label>
      <label>Paste RIS text<textarea rows={4} disabled={busy} value={raw} onChange={e=>reset(e.target.value)}/></label>
      <div className="n-actions">
        <button type="button" className="button button-secondary" disabled={busy||!raw.trim()} onClick={()=>inspect(raw)}>Preview RIS</button>
        <button type="button" className="button button-secondary" disabled={busy} onClick={()=>reset()}>Clear import</button>
      </div>
      <p role="status">{busy?"Reading file…":notice}</p>
      {batch&&<>
        <p role="status">{fresh.length} new · {duplicates} duplicate · {batch.skipped} incomplete · {batch.warnings} with omitted fields</p>
        <div style={{maxHeight:300,overflowY:"auto"}}>
          {fresh.map(item=>{
            const key=keyFor(item)
            const checked=!excluded.includes(key)
            return <label key={key} style={{display:"flex",alignItems:"baseline",padding:"10px 4px"}}>
              <input type="checkbox" style={{width:18,flexShrink:0}} checked={checked}
                disabled={!checked&&selected.length>=space}
                onChange={()=>exclude(checked?[...excluded,key]:excluded.filter(k=>k!==key))}/>
              <span>{item.title} ({item.publicationYear??"n.d."})<br/><small>{item.doi??"No supported DOI"}</small></span>
            </label>
          })}
        </div>
        <small>{selected.length} selected · {space} spaces available. Deselect entries to change which fit. Existing references stay unchanged.</small>
        <button type="button" className="button button-primary" disabled={!selected.length||selected.length>space} onClick={()=>{
          change([...items,...selected])
          reset()
          say("Imported "+selected.length+" into the shortlist.")
        }}>Add selected references</button>
      </>}
    </div>
  </details>
}
