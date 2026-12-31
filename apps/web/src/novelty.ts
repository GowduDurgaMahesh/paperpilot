export type Paper={title:string;abstract:string|null;doi:string|null;url:string;publicationYear:number|null};
export type Batch={query:string;retrieved:string;sources:Paper[]};
export type Decision={status:string;note:string};
const tokens=(s:string)=>Array.from(s.matchAll(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*/gu),m=>({
 word:m[0].normalize("NFC").toLowerCase(),start:m.index!,end:m.index!+m[0].length
}));
export function concepts(input:string){
 const lines=input.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 if(lines.length<2||lines.length>5)throw Error("Enter two to five concepts, one per line.");
 const seen=new Set<string>();
 return lines.map(line=>{
   const names=line.split("|").map(x=>x.trim());
   if(names.length>4)throw Error("Use up to four alternatives per line.");
   const phrases=names.map(name=>{
     const words=tokens(name).map(x=>x.word);
     if(!words.length||words.length>10)throw Error("Each term needs one to ten words.");
     const key=words.join(" ");
     if(seen.has(key))throw Error("Use each term only once, including synonyms.");
     seen.add(key);
     return words;
   });
   return {label:names[0]!,phrases};
 });
}

function evidence(value:string,field:string){
 const words=tokens(value);
 return (phrases:string[][])=>{
   for(let i=0;i<words.length;i++){
     for(const phrase of phrases){
       if(!phrase.every((word,k)=>word===words[i+k]?.word))continue;
       const start=words[i]!.start,end=words[i+phrase.length-1]!.end;
       return {field,before:(start>60?"…":"")+value.slice(Math.max(0,start-60),start),
        match:value.slice(start,end),after:value.slice(end,end+65)+(end+65<value.length?"…":"")};
     }
   }
   return null;
 };
}

export function screen(input:string,batches:Batch[]){
 const terms=concepts(input);
 if(!batches.length||batches.length>5)throw Error("Include one to five searches first.");
 const unique=new Map<string,{paper:Paper;queries:string[]}>();
 let total=0;
 for(const batch of batches){
   for(const p of batch.sources){
     total++;
     const id=p.doi?.trim().toLowerCase()||p.url;
     const item=unique.get(id)??{paper:p,queries:[]};
     if(!item.queries.includes(batch.query))item.queries.push(batch.query);
     if((p.abstract?.trim().length??0)>(item.paper.abstract?.trim().length??0))item.paper=p;
     unique.set(id,item);
   }
 }
 if(!total)throw Error("Include a search that returned records.");
 const rows=Array.from(unique,([id,{paper,queries}])=>{
   const title=evidence(paper.title,"Title");
   const abstract=evidence((paper.abstract??"").slice(0,20000),"Abstract");
   const hits=terms.map(t=>abstract(t.phrases)??title(t.phrases));
   const count=hits.filter(Boolean).length;
   const inAbstract=hits.filter(x=>x?.field==="Abstract").length;
   return {id,paper,queries,hits,count,inAbstract};
 }).sort((a,b)=>b.count-a.count||b.inAbstract-a.inAbstract||(b.paper.publicationYear??0)-(a.paper.publicationYear??0));
 const coverage=terms.map(({label},i)=>({label,found:rows.filter(r=>r.hits[i]).length,
   abstracts:rows.filter(r=>r.hits[i]?.field==="Abstract").length}));
 return {rows,coverage,duplicates:total-rows.length,missing:rows.filter(r=>!r.paper.abstract?.trim()).length,
   complete:rows.filter(r=>r.count===terms.length).length,
   together:rows.filter(r=>r.inAbstract===terms.length).length};
}
