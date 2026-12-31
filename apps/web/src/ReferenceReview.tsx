import {useEffect,useRef,useState} from "react"
import type {Reference} from "./references"
import {normalize} from "./verification"
import {applyFields,differences,fields,labels,readMatch,shown,type Field} from "./compareReference"

export default function ReferenceReview({item,update}:{item:Reference;update:(value:Reference)=>void}){
  const original=useRef(item)
  const pending=useRef<AbortController|null>(null)
  const [match,setMatch]=useState<ReturnType<typeof readMatch>|null>(null)
  const [chosen,select]=useState<Field[]>([])
  const [busy,wait]=useState(false)
  const [message,say]=useState("")
  useEffect(()=>()=>pending.current?.abort(),[])
  const id=normalize(item.doi??"")
  const changes=match?differences(item,match):[]
  if(!id)return <small>No supported DOI for comparison.</small>

  async function compare(){
    if(busy)return
    const controller=new AbortController()
    pending.current=controller
    const timer=setTimeout(()=>controller.abort(),12000)
    wait(true)
    say("Checking Crossref…")
    try{
      const res=await fetch("https://api.crossref.org/works/"+encodeURIComponent(id),{
        signal:controller.signal,credentials:"omit",referrerPolicy:"no-referrer"
      })
      if(!res.ok)throw Error()
      const result=readMatch(id,await res.json())
      setMatch(result)
      say("DOI matched. Check the publication before applying changes.")
    }catch{
      say("Could not confirm this DOI. Your reference is unchanged. Retry or open the source.")
    }finally{
      clearTimeout(timer)
      wait(false)
    }
  }

  return <div className="novelty11">
    <small>Imported RIS · {id} · {item===original.current?"Original metadata":"Edited in this tab"}</small>
    {!match&&<>
      <small>Comparison sends only this public DOI to Crossref.</small>
      <button type="button" className="button button-secondary" disabled={busy} onClick={compare}>Compare with Crossref</button>
    </>}
    <div role="status">{message}</div>
    {match&&<>
      <small>Checked {new Date(match.date).toLocaleString()}. Differences can reflect name formatting or publication dates. A matching DOI alone cannot confirm the intended source.</small>
      <table>
        <caption>{changes.length} fields available to update</caption>
        <thead><tr><th>Field</th><th>Shortlist</th><th>Crossref</th></tr></thead>
        <tbody>{fields.map(k=><tr key={k}>
          <th scope="row">{labels[k]}</th>
          <td>{shown(item,k)||"Missing"}</td>
          <td>{changes.includes(k)?<mark>{shown(match,k)}</mark>:shown(match,k)||"Unavailable"}</td>
        </tr>)}</tbody>
      </table>
      {changes.length>0&&<>
        <small>Choose fields for this shortlist and future exports. Existing evidence reports and downloaded files stay unchanged.</small>
        {changes.map(k=><label key={k} style={{display:"flex",alignItems:"center"}}>
          <input type="checkbox" style={{width:18}} checked={chosen.includes(k)}
            onChange={e=>select(e.target.checked?[...chosen,k]:chosen.filter(x=>x!==k))}/>
          Use Crossref {labels[k].toLowerCase()}
        </label>)}
        <button type="button" className="button button-primary" disabled={!chosen.length} onClick={()=>{
          update(applyFields(item,match,chosen))
          say("Updated "+chosen.map(k=>labels[k]).join(", ")+". Download again to keep the changes.")
          select([])
        }}>Apply selected changes</button>
      </>}
      {item!==original.current&&<button type="button" className="button button-secondary" onClick={()=>{
        update(original.current)
        say("Restored original RIS metadata.")
        select([])
      }}>Restore original reference</button>}
    </>}
  </div>
}