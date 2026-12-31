import {normalize} from "./verification.ts"
import type {Reference} from "./references.ts"

export function audit(text:string,items:Reference[]){
  if(text.length>200000)throw Error("Use up to 200,000 characters. No partial scan was performed.")
  const occurrences=new Map<string,{locations:number[];offsets:number[]}>()
  const lines=text.split(/\r\n?|\n/)
  let skipped=0
  for(const [index,line] of lines.entries()){
    for(const token of line.matchAll(/\b10\.\d{4,9}\/[^\s<>"\u201c\u201d\[\]{}]+/gi)){
      let value=token[0].replace(/[.,;:!?]+$/,"")
      let extra=(value.match(/\)/g)?.length??0)-(value.match(/\(/g)?.length??0)
      while(value.endsWith(")") && extra>0){value=value.slice(0,-1);extra--}
      const id=normalize(value)
      if(!id){skipped++;continue}
      const entry=occurrences.get(id)??{locations:[] as number[],offsets:[] as number[]}
      entry.locations.push(index+1)
      entry.offsets.push(token.index??0)
      occurrences.set(id,entry)
      if(occurrences.size>500)throw Error("More than 500 distinct DOIs. Check a smaller section.")
    }
  }
  const list=items.map(item=>({id:identifier(item),title:item.title}))
  const found=Array.from(occurrences,([id,entry])=>({id,...entry,title:list.find(x=>x.id===id)?.title}))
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


function words(value:string){
  return value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu," ").trim()
}

// Each candidate must consume words from both ends of its span.
function titleWindows(raw:string[]){
  const parts=raw.map(s=>/\b10\.\d{4,9}\//i.test(s)?"":words(s))
  const spans:{start:number;end:number;content:string;firstEnd:number;lastStart:number}[]=[]
  for(const [start,part] of parts.entries()){
    if(!part)continue
    let variants=[part]
    for(let end=start;end<Math.min(parts.length,start+3);end++){
      const next=parts[end]!
      if(!next)break
      if(end>start){
        const prior=raw[end-1]!.trimEnd()
        const current=raw[end]!.trimStart()
        if(/[.!?;]["'’”)]*$/.test(prior)||/^(?:\[\d+\]|\(\d+\)|\d+[.)]\s|[•▪]|https?:\/\/|[A-Z][\p{L}’'-]+,\s*[A-Z]\.)/u.test(current))break
        const repair=/\p{L}[-\u00ad‐]$/u.test(prior)&&/^\p{Ll}/u.test(current)
        variants=variants.flatMap(v=>repair?[v+" "+next,v+next]:[v+" "+next])
      }
      for(const value of variants){
        if(value.length>=12)spans.push({start,end,content:" "+value+" ",firstEnd:part.length,lastStart:value.length-next.length})
      }
    }
  }
  return spans
}

export function titleSuggestions(text:string,items:Reference[],result:ReturnType<typeof audit>){
  const known=new Set(result.matched.map(r=>r.id))
  const raw=text.split(/\r\n?|\n/)
  const spans=titleWindows(raw)
  const titles=items.map(item=>words(item.title))
  return items.flatMap((item,i)=>{
    const title=titles[i]!
    if(known.has(identifier(item))||title.length<12||title.split(" ").length<3)return []
    const needle=" "+title+" "
    const hits=spans.filter(span=>{
      const start=span.content.indexOf(needle)
      return start>=0&&start<span.firstEnd&&start+title.length>span.lastStart
    })
    if(!hits.length)return []
    // Hyphen variants can describe the same original lines.
    const ranges=hits.filter((hit,n)=>n===0||hit.start!==hits[n-1]?.start||hit.end!==hits[n-1]?.end)
      .map(hit=>[hit.start,hit.end] as const)
    function passage(index:number){
      const [start,end]=ranges[index]??ranges[0]!
      const context=raw.slice(start,end+1).join("\n")
      const years:string[]=context.match(/\b(?:18|19|20)\d{2}\b/g)??[]
      const yearNote=!item.publicationYear||!years.length?"Year not compared":
        years.includes(String(item.publicationYear))?"Year appears on line":"Check year difference"
      return {line:start+1,endLine:end+1,context,yearNote,index:ranges[index]?index:0}
    }
    const key=JSON.stringify([item.title,item.authors,item.journal,item.publicationYear,item.doi,item.url,item.imported])
    return [{item,key,...passage(0),passage,occurrences:ranges.length,
      ambiguous:titles.indexOf(title)!==titles.lastIndexOf(title)}]
  }).sort((a,b)=>a.line-b.line)
}

type DoiRow=ReturnType<typeof audit>["matched"][number]

export function doiPosition(row:DoiRow,choices:Record<string,number>){
  const requested=choices[row.id]??0
  const index=Number.isInteger(requested)&&requested>=0&&requested<row.locations.length?requested:0
  return {index,line:row.locations[index]!,offset:row.offsets[index]!}
}

export function bibliographyRows(result:ReturnType<typeof audit>,items:Reference[],suggestions:ReturnType<typeof titleSuggestions>,approved:string[],omitted:string[],choices:Record<string,number>={}){
  const exact=matchedReferences(result,items).map((item,i)=>{
    const row=result.matched[i]!
    return {item,id:row.id,...doiPosition(row,choices)}
  }).filter(row=>!omitted.includes(row.id))
    .sort((a,b)=>a.line-b.line||a.offset-b.offset)
  return [...exact,...suggestions.filter(row=>approved.includes(row.key))]
    .sort((a,b)=>a.line-b.line).map(row=>row.item)
}

export function choosePassages(rows:ReturnType<typeof titleSuggestions>,positions:Record<string,number>){
  return rows.map(row=>({...row,...row.passage(positions[row.key]??0)}))
}
