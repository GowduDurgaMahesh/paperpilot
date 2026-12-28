import test from "node:test";
import assert from "node:assert/strict";
const base="http://127.0.0.1:8790/api/projects";
async function call(method,path="",token="fixture-a",body){
 return fetch(base+path,{method,headers:{"Authorization":"Bearer "+token,"Content-Type":"application/json"},...(body?{body:JSON.stringify(body)}:{})});
}
test("local D1 project HTTP lifecycle and owner isolation",async()=>{
 const input={title:"Fictional",abstract:"Example",full_text:"Synthetic",status:"draft",user_id:"fixture-b"};
 assert.equal((await call("POST","","invalid",input)).status,401);
 const created=await call("POST","","fixture-a",input);
 assert.equal(created.status,201);
 const {id}=await created.json();
 const path="/"+id;
 try{
 assert.equal((await call("GET",path)).status,200);
 assert.equal((await call("GET",path,"fixture-b")).status,404);
 assert.equal((await call("PUT",path,"fixture-b",input)).status,404);
 assert.equal((await call("DELETE",path,"fixture-b")).status,404);
 assert.equal((await (await call("GET","","fixture-b")).json()).projects.length,0);
 assert.equal((await call("PUT",path,"fixture-a",{...input,title:"Updated"})).status,200);
 assert.equal((await (await call("GET",path)).json()).project.title,"Updated");
 assert.equal((await call("POST","","fixture-a",{...input,title:""})).status,400);
 }finally{assert.equal((await call("DELETE",path)).status,200);}
 assert.equal((await call("GET",path)).status,404);
});
