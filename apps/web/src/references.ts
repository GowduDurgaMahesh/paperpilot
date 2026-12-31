import {normalize} from "./verification.ts"

export type Reference = {
  title:string
  authors:string[]
  publicationYear:number|null
  journal:string|null
  doi:string|null
  url:string
  abstract:string|null
  retrieved:string
  imported?:boolean
  provider?:"Crossref"
}

const line=(value:string)=>value.replace(/[\s\u0000-\u001f\u007f-\u009f]+/g," ").trim()

export function publicLink(item:Reference){
  const doi=normalize(item.doi??"")
  if(doi)return "https://doi.org/"+doi
  try{
    const url=new URL(item.url)
    if(url.protocol==="https:"&&!url.username&&!url.password)return url.href
  }catch{ /* Some publications have no usable link. */ }
  return ""
}

export function keyFor(item:Reference){
  const id=normalize(item.doi??"")||normalize(item.url)
  if(id)return "doi:"+id
  return JSON.stringify([line(item.title).toLowerCase(),item.publicationYear,
    line(item.journal??"").toLowerCase(),item.authors.map(a=>line(a).toLowerCase()),publicLink(item)])
}

export function unique(items:Reference[]){
  const keys=new Set<string>()
  return items.filter(item=>{
    const key=keyFor(item)
    if(keys.has(key))return false
    keys.add(key)
    return true
  })
}

export function exportList(items:Reference[],format:"ris"|"txt"){
  const rows=unique(items).map((item,i)=>{
    const title=line(item.title)
    const authors=item.authors.map(line).filter(Boolean)
    const year=item.publicationYear?String(item.publicationYear):""
    const journal=line(item.journal??"")
    const link=publicLink(item)
    const doi=normalize(item.doi??"")||normalize(link)
    if(format==="txt")return [
      "["+(i+1)+"] "+(authors.join(", ")||"Author unavailable")+" ("+(year||"n.d.")+").",
      title,journal,link
    ].filter(Boolean).join(" ")
    // Search metadata does not reliably distinguish articles, books and proceedings.
    return ["TY  - GEN","TI  - "+title,...authors.map(a=>"AU  - "+a),
      year&&"PY  - "+year,journal&&"T2  - "+journal,doi&&"DO  - "+doi,
      link&&"UR  - "+link,"ER  - "].filter(Boolean).join("\r\n")
  })
  return rows.length?rows.join("\r\n\r\n")+"\r\n":""
}
