import {normalize} from "./verification.ts"
import {keyFor,publicLink,type Reference} from "./references.ts"

export const maxBytes=1024*1024

export function parseRis(text:string){
  if(text.length>maxBytes||new TextEncoder().encode(text).length>maxBytes)
    throw Error("Choose a smaller RIS file (maximum 1 MiB).")
  if(/[\0\ufffd]/.test(text))throw Error("Use a UTF-8 RIS file.")
  const records:Reference[]=[]
  let fields:Map<string,string[]>|null=null
  let skipped=0
  let warnings=0
  for(const line of text.replace(/^\uFEFF/,"").split(/\r\n?|\n/)){
    const tag=/^([A-Z][A-Z0-9])[ \t]+-[ \t]*(.*)$/.exec(line)
    if(!tag)continue
    const code=tag[1]!
    const value=tag[2]!.trim()
    if(code==="TY"){
      if(fields)skipped++
      fields=new Map<string,string[]>()
      continue
    }
    if(!fields)continue
    if(code!=="ER"){
      if(value&&["TI","T1","AU","A1","PY","Y1","DA","T2","JO","JF","DO","UR"].includes(code)){
        if(!fields.has(code))fields.set(code,[])
        fields.get(code)!.push(value)
      }
      continue
    }
    const get=(key:string):string=>fields?.get(key)?.[0]??""
    const title=get("TI")||get("T1")
    const authors=fields.get("AU")??fields.get("A1")??[]
    const rawYear=get("PY")||get("Y1")||get("DA")
    const year=rawYear.match(/^([1-9]\d{3})\b/)?.[1]
    const doi=normalize(get("DO"))||normalize(get("UR"))||null
    const item:Reference={
      title,authors,doi,publicationYear:year?Number(year):null,
      journal:get("T2")||get("JO")||get("JF")||null,
      url:get("UR"),abstract:null,retrieved:"",imported:true
    }
    if(!title){skipped++}
    else {
      item.url=publicLink(item)
      if((rawYear&&!year)||(get("DO")&&!normalize(get("DO")))||(get("UR")&&!item.url))warnings++
      records.push(item)
      if(records.length>250)throw Error("Import up to 250 records per batch.")
    }
    fields=null
  }
  if(fields)skipped++
  if(!records.length)throw Error("No complete RIS records found. Include TY, a title (TI or T1) and ER. Plain text lists cannot be restored.")
  return {records,skipped,warnings}
}

export function additions(current:Reference[],incoming:Reference[]){
  const seen=new Set(current.map(keyFor))
  const fresh=incoming.filter(item=>{
    const key=keyFor(item)
    if(seen.has(key))return false
    seen.add(key)
    return true
  })
  return {fresh,duplicates:incoming.length-fresh.length,space:Math.max(0,50-current.length)}
}
