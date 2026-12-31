export type Source = {title:string; text:string; doi:string|null};
export const limit=50000;
type Token={word:string;start:number;end:number};
type Hit={draft:number;source:number;length:number};
function tokens(text:string):Token[]{
 return Array.from(text.matchAll(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*/gu),m=>({
   word:m[0].normalize("NFC").toLowerCase(),start:m.index!,end:m.index!+m[0].length
 }));
}
const width=8;
function phrase(words:Token[],i:number){
 return words.slice(i,i+width).map(t=>t.word).join(" ");
}
function excerpt(text:string,words:Token[],start:number,count:number){
 const value=text.slice(words[start]!.start,words[start+count-1]!.end);
 return value.length>400?value.slice(0,399)+"…":value;
}
export function compare(draft:string,sources:Source[]){
 if(draft.length>limit||sources.length>11)throw Error("Reduce the text or number of sources.");
 const words=tokens(draft);
 if(words.length<width)throw Error("Enter at least eight words from your draft.");
 const keys=words.slice(width-1).map((_,i)=>phrase(words,i));
 const covered=new Uint8Array(words.length);
 const reports=[];
 for(const item of sources){
   const other=tokens(item.text.slice(0,limit));
   if(other.length<width)continue;
   const index=new Map<string,number>();
   for(let i=0;i+width<=other.length;i++){
     const key=phrase(other,i);
     if(!index.has(key))index.set(key,i);
   }
   const hits:Hit[]=[];
   let last:Hit|undefined;
   for(let d=0;d<keys.length;d++){
     const s=index.get(keys[d]!);
     if(s===undefined){last=undefined;continue;}
     covered.fill(1,d,d+width);
     // Extend only if the same source passage continues in order.
     if(last&&other[last.source+last.length]?.word===words[d+width-1]!.word)last.length++;
     else {last={draft:d,source:s,length:width};hits.push(last);}
   }
   reports.push({
    title:item.title,doi:item.doi,truncated:item.text.length>limit,words:other.length,total:hits.length,
    examples:hits.sort((a,b)=>b.length-a.length).slice(0,5).map(h=>({
     count:h.length,position:h.draft+1,sourcePosition:h.source+1,
     draft:excerpt(draft,words,h.draft,h.length),source:excerpt(item.text,other,h.source,h.length)
    }))
   });
 }
 if(!reports.length)throw Error("Add at least eight source words or search for publications with available abstracts.");
 return {words:words.length,matched:covered.reduce((a,b)=>a+b,0),reports,skipped:sources.length-reports.length};
}
