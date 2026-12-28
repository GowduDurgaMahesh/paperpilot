import {test} from "node:test";
import assert from "node:assert/strict";
import {parseDocumentUpload} from "./multipart-upload.mjs";
const url="https://example.invalid/api/documents/extract";
function upload(files){const body=new FormData();for(const [key,name,type,size] of files)body.append(key,new Blob([new Uint8Array(size)],{type}),name);return new Request(url,{method:"POST",body});}
test("single supported file accepted",async()=>{for(const [name,type,format] of [["a.pdf","application/pdf","pdf"],["a.docx","application/vnd.openxmlformats-officedocument.wordprocessingml.document","docx"]]){const r=await parseDocumentUpload(upload([["file",name,type,10]]));assert.equal(r.format,format);assert.equal(r.file.size,10);}});
test("reject extra files, wrong field, MIME mismatch and oversize",async()=>{const f=["file","a.pdf","application/pdf",10];for(const [files,status] of [[[f,f],400],[[["other",...f.slice(1)]],400],[[["file","a.pdf","text/plain",10]],415],[[["file","a.pdf","application/pdf",1048577]],413]])assert.equal((await parseDocumentUpload(upload(files))).status,status);});
