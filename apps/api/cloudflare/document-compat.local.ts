// Local synthetic fixture experiment only. Never deploy.
import {getDocument} from "pdfjs-dist/legacy/build/pdf.mjs";
import {WorkerMessageHandler} from "pdfjs-dist/legacy/build/pdf.worker.mjs";
// Explicit in-process PDF.js worker for the local compatibility experiment.
(globalThis as any).pdfjsWorker = {WorkerMessageHandler};
import mammoth from "mammoth";
import {validateDocxArchive} from "../src/docx-validation.ts";
import {Buffer} from "node:buffer";
export default {async fetch(request){
 const path=new URL(request.url).pathname;
 if(path==="/")return Response.json({pdf:typeof getDocument==="function",docx:typeof mammoth.extractRawText==="function",archiveValidation:typeof validateDocxArchive==="function"});
 if(request.method!=="POST"||!["/pdf","/docx"].includes(path))return new Response(null,{status:404});
 const declared=request.headers.get("Content-Length");
 if(declared!==null&&Number(declared)>1048576)return new Response(null,{status:413});
 const reader=request.body?.getReader();if(!reader)return new Response(null,{status:400});
 const chunks=[];let size=0;
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>1048576){await reader.cancel();return new Response(null,{status:413});}chunks.push(value);}
 const buffer=Buffer.concat(chunks);
 let stage="input";
 try{
 let text;
 if(path==="/pdf"){
 if(buffer.subarray(0,5).toString("ascii")!=="%PDF-")return new Response(null,{status:400});
 stage="pdf-load";
 const task=getDocument({data:new Uint8Array(buffer),useSystemFonts:false,isEvalSupported:false});
 try{const doc=await task.promise;if(doc.numPages>5)return new Response(null,{status:413});stage="pdf-text";const parts=[];for(let n=1;n<=doc.numPages;n++){const page=await doc.getPage(n);try{const content=await page.getTextContent();parts.push(content.items.map(item=>"str" in item?item.str:"").join(" "));}finally{page.cleanup();}}text=parts.join("\n");}finally{await task.destroy();}
 }else{stage="docx-archive";await validateDocxArchive(buffer);stage="docx-text";text=(await mammoth.extractRawText({arrayBuffer:buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.byteLength)})).value;}
 return Response.json({text:text.trim(),privacy:{persisted:false,storage:"memory_only"}},{headers:{"Cache-Control":"no-store"}});
 }catch(error){console.error("Synthetic fixture extraction failed",path,error instanceof Error?error.stack:String(error));return Response.json({error:"EXTRACTION_FAILED",stage,diagnostic:error instanceof Error?error.message:String(error)},{status:400});}
}};
