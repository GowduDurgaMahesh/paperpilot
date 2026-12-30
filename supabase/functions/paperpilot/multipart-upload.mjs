// Candidate parser. Bound the entire envelope before invoking formData().
export async function parseDocumentUpload(request){
 const fail=(status,code)=>({status,code});
 const limit=1048576, envelopeLimit=limit+16384;
 const type=request.headers.get("Content-Type")??"";
 if(!/^multipart\/form-data\s*;/i.test(type))return fail(415,"UNSUPPORTED_FILE");
 if(Number(request.headers.get("Content-Length"))>envelopeLimit)return fail(413,"FILE_TOO_LARGE");
 const reader=request.body?.getReader();if(!reader)return fail(400,"FILE_REQUIRED");
 const chunks=[];let size=0;
 try{
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>envelopeLimit){void reader.cancel().catch(()=>{});return fail(413,"FILE_TOO_LARGE");}chunks.push(value);}
  const form=await new Response(new Blob(chunks),{headers:{"Content-Type":type}}).formData();
  const entries=[...form.entries()];
  if(entries.length!==1||entries[0][0]!=="file"||typeof entries[0][1]==="string")return fail(400,"FILE_REQUIRED");
  const file=entries[0][1];
  if(file.size>limit)return fail(413,"FILE_TOO_LARGE");
  const format=/\.pdf$/i.test(file.name)&&file.type==="application/pdf"?"pdf":/\.docx$/i.test(file.name)&&file.type==="application/vnd.openxmlformats-officedocument.wordprocessingml.document"?"docx":null;
  if(!format)return fail(415,"UNSUPPORTED_FILE");
  return {file,format};
 }catch{return fail(400,"INVALID_UPLOAD");}
}
