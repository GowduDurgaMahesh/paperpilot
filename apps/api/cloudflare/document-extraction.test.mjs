import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import router from "../dist/documents.js";
import {readFile} from "node:fs/promises";
test("existing document endpoint extracts fixtures and rejects malformed uploads",async()=>{
 const app=express();app.use("/documents",router);
 const server=app.listen(0,"127.0.0.1");
 try{
 await new Promise((resolve,reject)=>{if(server.listening)resolve();else{server.once("listening",resolve);server.once("error",reject);}});
 const url="http://127.0.0.1:"+server.address().port+"/documents/extract";
 async function upload(name,mime,bytes){
 const form=new FormData();form.append("file",new Blob([bytes],{type:mime}),name);
 return fetch(url,{method:"POST",body:form});
 }
 for(const [name,mime] of [["fixture.pdf","application/pdf"],["fixture.docx","application/vnd.openxmlformats-officedocument.wordprocessingml.document"]]){
 const response=await upload(name,mime,await readFile(new URL("./"+name,import.meta.url)));
 assert.equal(response.status,200);
 const result=await response.json();
 assert.match(result.document.text,/Fictional manuscript/);
 assert.equal(result.privacy.persisted,false);
 assert.equal(result.privacy.storage,"memory_only");
 assert.equal((await upload(name,mime,"invalid document")).status,400);
 }
 assert.equal((await upload("fixture.txt","text/plain","fictional")).status,415);
 }finally{await new Promise(resolve=>server.close(resolve));}
});
