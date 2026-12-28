import {normalizeSources} from "./research-discovery";
export async function verifyDoi(doi:string,fetcher:typeof fetch=fetch){
 doi=doi.trim();
 if(!/^10\.\d{4,9}\/[^\s]+$/.test(doi)||doi.length>500)throw Error("Invalid DOI.");
 const response=await fetcher("https://api.crossref.org/works/"+encodeURIComponent(doi),{credentials:"omit",redirect:"error",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(15000)});
 if(response.status===404)return {status:"not_found_in_crossref" as const,source:null};
 if(!response.ok||!response.body)throw Error("Metadata provider unavailable.");
 const reader=response.body.getReader();let raw="",size=0;const decoder=new TextDecoder();
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>1000000){await reader.cancel();throw Error("Response too large.");}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();}finally{reader.releaseLock();}
 const source=normalizeSources([JSON.parse(raw)?.message])[0];
 if(!source||source.doi?.toLowerCase()!==doi.toLowerCase())throw Error("DOI metadata mismatch.");
 return {status:"metadata_matched" as const,source};
}
