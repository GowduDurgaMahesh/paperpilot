import {normalize} from "./verification.ts"
import type {Reference} from "./references.ts"

export function audit(text:string,items:Reference[]){
  if(text.length>200000)throw Error("Use up to 200,000 characters. No partial scan was performed.")
  const occurrences=new Map<string,number[]>()
  const lines=text.split(/\r\n?|\n/)
  let skipped=0
  for(const [index,line] of lines.entries()){
    for(const [raw] of line.matchAll(/\b10\.\d{4,9}\/[^\s<>"\u201c\u201d\[\]{}]+/gi)){
      let value=raw.replace(/[.,;:!?]+$/,"")
      let extra=(value.match(/\)/g)?.length??0)-(value.match(/\(/g)?.length??0)
      while(value.endsWith(")") && extra>0){value=value.slice(0,-1);extra--}
      const id=normalize(value)
      if(!id){skipped++;continue}
      if(!occurrences.has(id))occurrences.set(id,[])
      occurrences.get(id)!.push(index+1)
      if(occurrences.size>500)throw Error("More than 500 distinct DOIs. Check a smaller section.")
    }
  }
  const list=items.map(item=>({id:identifier(item),title:item.title}))
  const found=Array.from(occurrences,([id,locations])=>({id,locations,title:list.find(x=>x.id===id)?.title}))
  return {
    matched:found.filter(row=>row.title!==undefined),
    missing:found.filter(row=>row.title===undefined),
    repeated:found.filter(row=>row.locations.length>1),
    absent:list.filter(row=>row.id&&!occurrences.has(row.id)),
    unsupported:list.filter(row=>!row.id),
    skipped
  }
}

export function auditReport(result:ReturnType<typeof audit>){
  const lines=["Paperpilot — DOI comparison",new Date().toISOString(),
    "Line numbers refer to the submitted text. Repetition may be intentional. A DOI match does not verify a source or claim.",
    "Unsupported text candidates skipped — "+result.skipped]
  for(const [heading,rows] of [
    ["Missing from shortlist",result.missing],["Matched",result.matched],["Repeated in text",result.repeated],
    ["Shortlist DOI absent from text",result.absent],["No comparable DOI",result.unsupported]
  ] as const){
    lines.push("",heading+" ("+rows.length+")")
    for(const row of rows)lines.push([row.id,row.title,"locations" in row?"Lines "+row.locations.join(", "):""].filter(Boolean).join(" · "))
  }
  return lines.join("\n")
}

function identifier(item:Reference){
  return normalize(item.doi??"")||normalize(item.url)
}

export function matchedReferences(result:ReturnType<typeof audit>,items:Reference[]){
  const records:Reference[]=[]
  for(const row of result.matched){
    const source=items.find(item=>identifier(item)===row.id)
    if(source)records.push(source)
  }
  return records
}
