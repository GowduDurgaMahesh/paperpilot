import test from "node:test";
import assert from "node:assert/strict";
import {protectedProject} from "./protected-project.mjs";
test("protected route enforces authentication and ownership",async()=>{
 let calls=0;
 const db={prepare(){return {bind(id,owner){return {first:async()=>{calls++;return id==="p"&&owner==="a"?{id:"p",title:"Fictional"}:null;}}}}}};
 const auth={auth:{getUser:async token=>["a","b"].includes(token)?{data:{user:{id:token,is_anonymous:false}}}:{error:"invalid"}}};
 const req=(token,path="/api/projects/p",method="GET")=>new Request("https://example.test"+path,{method,headers:token?{Authorization:"Bearer "+token,"X-User-Id":"a"}:{}});
 assert.equal((await protectedProject(req(null),db,auth)).status,401);
 assert.equal((await protectedProject(req("invalid"),db,auth)).status,401);
 assert.equal(calls,0);
 assert.equal((await protectedProject(req("b"),db,auth)).status,404);
 const own=await protectedProject(req("a"),db,auth);
 assert.equal(own.status,200);assert.equal((await own.json()).project.id,"p");
 assert.equal((await protectedProject(req("a","/api/projects/%ZZ"),db,auth)).status,400);
 assert.equal((await protectedProject(req("a","/api/projects/p","DELETE"),db,auth)).status,405);
 assert.equal((await protectedProject(req("a"),{prepare(){throw Error("private");}},auth)).status,503);
});
