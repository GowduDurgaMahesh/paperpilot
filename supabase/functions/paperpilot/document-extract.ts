import { getDocumentProxy } from "npm:unpdf@1.4.0";
import { SaxesParser } from "npm:saxes@6.0.0";
import {Buffer} from "node:buffer";
import {validateDocxArchive} from "./docx-validation.ts";
import {parseDocumentUpload} from "./multipart-upload.mjs";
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
   const doc=await getDocumentProxy(new Uint8Array(buffer),{useSystemFonts:false,isEvalSupported:false,verbosity:0});
   try{
    pageCount=doc.numPages;
    if(pageCount>5)return fail("TOO_MANY_PAGES",413,"PDF exceeds the current five-page test limit.");
    const parts:string[]=[];let count=0;
    for(let n=1;n<=pageCount;n++){const page=await doc.getPage(n);try{const content=await page.getTextContent();const part=content.items.map(item=>"str" in item?item.str:"").join(" ");count+=part.length+(n>1?2:0);if(count>max)return fail("TEXT_TOO_LARGE",413,"Extracted text exceeds the processing limit.");parts.push(part);}finally{page.cleanup();}}
    text=parts.join("\n\n");
   }finally{await doc.destroy();}
  }else{
   try{text=readBody(await validateDocxArchive(buffer));}catch{return fail("INVALID_DOCX",400,"Invalid DOCX package or archive safety limit exceeded.");}

  }
  if(text.length>max)return fail("TEXT_TOO_LARGE",413,"Extracted text exceeds the processing limit.");
  text=text.replace(/\r\n?/gu,"\n").trim();
  return reply({document:{filename:file.name,format,sizeBytes:file.size,pageCount,characterCount:text.length,wordCount:text?text.split(/\s+/u).length:0,extractionStatus:text?"completed":format==="pdf"?"no_extractable_text":"empty_document",text},privacy:{persisted:false,storage:"memory_only"}},200);
 }catch{return fail("EXTRACTION_FAILED",400,"Document text could not be extracted.");}
}

function readBody(xml:string) {
 const parser=new SaxesParser({xmlns:true});
 const namespaces=new Set(["http://schemas.openxmlformats.org/wordprocessingml/2006/main","http://purl.oclc.org/ooxml/wordprocessingml/main"]);
 let inside=false,body=false,found=false,text="";
 parser.on("doctype",()=>{throw Error("Unsupported document type");});
 parser.on("opentag",tag=>{
   if(!namespaces.has(tag.uri))return;
   if(tag.local==="body")found=body=true;
   if(!body)return;
   if(tag.local==="t")inside=true;
   if(tag.local==="tab")text+="\t";
   if(tag.local==="br"||tag.local==="cr")text+="\n";
 });
 parser.on("text",s=>{if(inside)text+=s;});
 parser.on("cdata",s=>{if(inside)text+=s;});
 parser.on("closetag",tag=>{
   if(!namespaces.has(tag.uri))return;
   if(tag.local==="t")inside=false;
   if(tag.local==="p"&&body)text+="\n\n";
   if(tag.local==="body")body=false;
 });
 parser.write(xml).close();
 if(!found)throw Error("Missing Word body");
 return text;
}
