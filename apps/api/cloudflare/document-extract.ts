import {getDocument} from "pdfjs-dist/legacy/build/pdf.mjs";
import {WorkerMessageHandler} from "pdfjs-dist/legacy/build/pdf.worker.mjs";
import mammoth from "mammoth";
import {Buffer} from "node:buffer";
import {validateDocxArchive} from "../src/docx-validation.ts";
import {parseDocumentUpload} from "./multipart-upload.mjs";
(globalThis as any).pdfjsWorker={WorkerMessageHandler};
// Conservative candidate limits until hosted resource tests pass.
export async function extractDocument(request:Request){
 const reply=(body:unknown,status:number)=>Response.json(body,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
 const fail=(code:string,status:number,message:string)=>reply({error:{code,message}},status);
 const parsed=await parseDocumentUpload(request);
 if(!parsed.file)return fail(parsed.code,parsed.status,"Upload one supported PDF or DOCX within the processing limits.");
 const {file,format}=parsed;
 const buffer=Buffer.from(await file.arrayBuffer());
 let text="",pageCount:number|null=null;
 const max=2000000;
 try{
  if(format==="pdf"){
   if(buffer.subarray(0,5).toString("ascii")!=="%PDF-")return fail("INVALID_PDF",400,"Invalid PDF signature.");
   const task=getDocument({data:new Uint8Array(buffer),useSystemFonts:false,isEvalSupported:false});
   try{
    const doc=await task.promise;pageCount=doc.numPages;
    if(pageCount>5)return fail("TOO_MANY_PAGES",413,"PDF exceeds the current five-page test limit.");
    const parts:string[]=[];let count=0;
    for(let n=1;n<=pageCount;n++){const page=await doc.getPage(n);try{const content=await page.getTextContent();const part=content.items.map(item=>"str" in item?item.str:"").join(" ");count+=part.length+(n>1?2:0);if(count>max)return fail("TEXT_TOO_LARGE",413,"Extracted text exceeds the processing limit.");parts.push(part);}finally{page.cleanup();}}
    text=parts.join("\n\n");
   }finally{await task.destroy();}
  }else{
   try{await validateDocxArchive(buffer);}catch{return fail("INVALID_DOCX",400,"Invalid DOCX package or archive safety limit exceeded.");}
   text=(await mammoth.extractRawText({arrayBuffer:buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.byteLength)} as any)).value;
  }
  if(text.length>max)return fail("TEXT_TOO_LARGE",413,"Extracted text exceeds the processing limit.");
  text=text.replace(/\r\n?/gu,"\n").trim();
  return reply({document:{filename:file.name,format,sizeBytes:file.size,pageCount,characterCount:text.length,wordCount:text?text.split(/\s+/u).length:0,extractionStatus:text?"completed":format==="pdf"?"no_extractable_text":"empty_document",text},privacy:{persisted:false,storage:"memory_only"}},200);
 }catch{return fail("EXTRACTION_FAILED",400,"Document text could not be extracted.");}
}
