export type Source = {title:string; doi:string|null; publicationYear:number|null; abstract:string|null}
export type RecordInfo = {doi:string; title:string; year:number|null; via:string; date:string}
export type Entry = {id:string; record:RecordInfo|null; title:string; year:string; claim:string; evidence:string; locator:string; verdict:string; notes:string}

export function normalize(value:string){
  const id=value.trim().replace(/^(?:https:\/\/(?:dx\.)?doi\.org\/|doi:\s*)/i,"").toLowerCase()
  return /^10\.\d{4,9}\/[-a-z0-9._;()/:]{1,200}$/.test(id)?id:""
}
export function candidates(text:string){
  const ids=new Set<string>()
  for(const [raw] of text.matchAll(/\b10\.\d{4,9}\/[-a-z0-9._;()/:]+/gi)){
    let val=raw.replace(/[.;:]+$/,"")
    if(val.endsWith(")")&&!val.includes("(")) val=val.slice(0,-1)
    const id=normalize(val)
    if(id)ids.add(id)
    if(ids.size>=50)break
  }
  return [...ids]
}
export function parseWork(id:string,data:unknown):RecordInfo{
  const w=(data as {message?:{DOI?:unknown;title?:unknown;published?:{"date-parts"?:unknown[][]}}})?.message
  const title=Array.isArray(w?.title)?w.title[0]:null
  const year=w?.published?.["date-parts"]?.[0]?.[0]
  if(!id||typeof w?.DOI!=="string"||normalize(w.DOI)!==id||typeof title!=="string"||!title.trim())throw Error("Unconfirmed record")
  return {doi:id,title:title.trim(),year:typeof year==="number"?year:null,via:"Crossref DOI lookup",date:new Date().toISOString()}
}
const clean=(s:string)=>s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim()
export function flags(e:Entry){
  const out:string[]=[]
  if(!e.record)out.push("DOI record unconfirmed")
  else{
    if(!e.title.trim())out.push("Title not compared")
    else if(clean(e.title)!==clean(e.record.title))out.push("Title differs")
    if(!e.year||!e.record.year)out.push("Year not compared")
    else if(e.year!==String(e.record.year))out.push("Year differs")
  }
  if(!e.claim.trim())out.push("No claim supplied")
  if(!e.evidence.trim())out.push("Missing evidence")
  if(e.claim.trim()&&e.evidence.trim()){
    const nums=(s:string)=>s.match(/[-+]?\d+(?:[.,]\d+)*%?/g)??[]
    const values=new Set(nums(e.evidence))
    const missing=[...new Set(nums(e.claim).filter(n=>!values.has(n)))]
    if(missing.length)out.push("Claim numbers absent from excerpt — "+missing.join(", "))
    const negative=/\b(no|not|never|without|neither|failed to|didn't|cannot)\b/i
    if(negative.test(e.claim)!==negative.test(e.evidence))out.push("Possible negation mismatch")
    if(!e.locator.trim())out.push("Missing page or section")
  }
  return out
}
export function report(rows:Entry[],question:string){
  return ["PAPERPILOT • Research evidence report",new Date().toISOString(),
    "Research question — "+(question.trim()||"Unspecified"),
    rows.length+(rows.length===1?" entry • ":" entries • ")+rows.filter(e=>e.verdict==="Unresolved").length+" unresolved • "+rows.filter(e=>flags(e).length).length+" with warnings",
    "Scope limited to added entries. Metadata cannot establish factual support. Number and negation checks may miss errors or raise false alarms. Verdicts are human assessments. Confirm context in the original source.",
    ...rows.map((e,i)=>["ENTRY "+(i+1),"Submitted citation — "+[e.title,e.year,e.id].filter(Boolean).join(" · "),
      e.record?[e.record.title,e.record.year??"Year unavailable","https://doi.org/"+e.record.doi,e.record.via,e.record.date].join(" · "):"No confirmed source record",
      "Claim — "+e.claim,"Excerpt — "+e.evidence,"Location — "+e.locator,
      "Checks — "+(flags(e).join(" / ")||"Title and year match. No simple text warnings."),
      "Reviewer — "+e.verdict,"Notes — "+e.notes].join("\n"))].join("\n\n")
}
