import {normalize,parseWork} from "./verification.ts"
import type {Reference} from "./references.ts"

export const labels={title:"Title",publicationYear:"Year",journal:"Publication",authors:"Authors"}
export type Field=keyof typeof labels
export const fields=Object.keys(labels) as Field[]
type Metadata=Pick<Reference,Field>
type Match=Metadata & {doi:string; date:string}

function clean(value:unknown){
  return typeof value==="string"?value.replace(/\s+/g," ").trim():""
}

function authorName(person:unknown){
  if(!person||typeof person!=="object")return ""
  const a=person as Record<string,unknown>
  return clean(a.name)||[clean(a.family),clean(a.given)].filter(Boolean).join(", ")
}

export function readMatch(id:string,data:unknown):Match{
  const record=parseWork(id,data)
  const work=(data as {message:Record<string,unknown>}).message
  const container=work["container-title"]
  const people=work.author
  const authors=Array.isArray(people)&&people.length<=250?people.map(authorName):[]
  const year=record.year
  const title=clean(record.title)
  if(!title||title.length>10000)throw Error("Invalid title")
  return {
    doi:record.doi,date:record.date,title,
    publicationYear:year!==null&&Number.isInteger(year)&&year>=1000&&year<=9999?year:null,
    journal:Array.isArray(container)?clean(container[0])||null:null,
    authors:authors.every(Boolean)?authors:[]
  }
}

export function shown(item:Metadata,key:Field){
  const value=item[key]
  return Array.isArray(value)?value.join("; "):String(value??"")
}

export function differences(item:Reference,match:Match){
  if(!match.doi||normalize(item.doi??"")!==match.doi)throw Error("Different DOI")
  return fields.filter(k=>shown(match,k)&&shown(item,k)!==shown(match,k))
}

export function applyFields(item:Reference,match:Match,chosen:Field[]):Reference{
  const allowed=differences(item,match)
  const next={...item}
  for(const field of chosen){
    if(allowed.includes(field))Object.assign(next,{[field]:match[field]})
  }
  return next
}