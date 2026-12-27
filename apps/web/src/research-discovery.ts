export type Source={title:string;authors:string[];publicationYear:number|null;journal:string|null;doi:string|null;url:string;abstract:string|null;provider:"Crossref"};
export function normalizeSources(items:unknown):Source[]{
 if(!Array.isArray(items))throw Error("Invalid Crossref response.");
 const seen=new Set<string>();const result:Source[]=[];
 for(const item of items.slice(0,10)){
 const title=typeof item?.title?.[0]==="string"?item.title[0].trim().slice(0,1000):"";
 const doi=typeof item?.DOI==="string"&&/^10\.\d{4,9}\/[^\s]+$/.test(item.DOI)&&item.DOI.length<=500?item.DOI:null;
 if(!title||!doi||seen.has(doi.toLowerCase()))continue;
 seen.add(doi.toLowerCase());
 const year=item.published?.["date-parts"]?.[0]?.[0];
 result.push({title,doi,url:"https://doi.org/"+encodeURIComponent(doi).replace(/%2F/g,"/"),authors:Array.isArray(item.author)?item.author.slice(0,50).map((a:any)=>[a?.given,a?.family].filter(x=>typeof x==="string").join(" ").slice(0,200)).filter(Boolean):[],publicationYear:Number.isInteger(year)&&year>=1000&&year<=2100?year:null,journal:typeof item["container-title"]?.[0]==="string"?item["container-title"][0].slice(0,500):null,abstract:typeof item.abstract==="string"?item.abstract.replace(/<[^>]*>/g," ").slice(0,10000):null,provider:"Crossref"});
 }
 return result;
}
export async function discoverSources(query:string,fetcher:typeof fetch=fetch){
 query=query.trim();if(!query||query.length>300)throw Error("Enter 1–300 characters.");
 const url=new URL("https://api.crossref.org/works");url.searchParams.set("query.bibliographic",query);url.searchParams.set("rows","10");
 const response=await fetcher(url,{signal:AbortSignal.timeout(15000),credentials:"omit",referrerPolicy:"no-referrer",redirect:"error"});
 if(!response.ok)throw Error("Crossref unavailable ("+response.status+").");
 if(!response.body)throw Error("Empty response.");
 const reader=response.body.getReader();const decoder=new TextDecoder();let size=0,raw="";
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>2000000){await reader.cancel();throw Error("Response too large.");}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();}finally{reader.releaseLock();}
 const message=JSON.parse(raw)?.message;const sources=normalizeSources(message?.items);
 return {query,totalResults:Number.isSafeInteger(message?.["total-results"])?Math.max(0,message["total-results"]):0,returnedResults:sources.length,sources,provider:"Crossref" as const,limitations:["Metadata is not full-text evidence or peer review.","Search results do not establish novelty or validate claims."]};
}
