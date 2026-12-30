import {handle} from "./index.ts";
import assert from "node:assert/strict";
const owner="00000000-0000-4000-8000-000000000001";
const root="https://example.invalid/paperpilot/api/";
function call(path:string,method="GET",body?:unknown){
  const headers=new Headers({authorization:"Bearer fictional"});
  if(body && !(body instanceof FormData))headers.set("content-type","application/json");
  return handle(new Request(root+path,{method,headers,body:body instanceof FormData?body:JSON.stringify(body)}));
}
Deno.test("private API contracts",async()=>{
  const original=globalThis.fetch;
  Deno.env.set("SUPABASE_URL","https://example.invalid");
  Deno.env.set("SUPABASE_ANON_KEY","fictional");
  let anonymous=false;
  globalThis.fetch=async(url,init)=>{
    const u=new URL(String(url));
    assert.equal(new Headers(init?.headers).get("authorization"),"Bearer fictional");
    if(u.pathname==="/auth/v1/user")return Response.json({id:owner,role:"authenticated",is_anonymous:anonymous});
    assert.equal(u.pathname,"/rest/v1/projects");
    if(init?.method==="POST")assert.equal(JSON.parse(String(init.body)).user_id,owner);
    else assert.equal(u.searchParams.get("user_id"),"eq."+owner);
    return Response.json([{id:owner}]);
  };
  try{
    assert.equal((await handle(new Request(root+"projects"))).status,401);
    assert.equal((await handle(new Request(root+"projects",{headers:{Origin:"https://example.invalid"}}))).status,403);
    anonymous=true;
    assert.equal((await call("projects")).status,401);
    anonymous=false;
    const data={title:"Fictional",abstract:"",full_text:null,status:"draft",user_id:"spoof"};
    assert.equal((await call("projects","POST",data)).status,201);
    assert.equal((await call("projects","POST",{})).status,400);
    assert.equal((await call("projects")).status,200);
    for(const method of ["GET","PUT","DELETE"])assert.equal((await call("projects/"+owner,method,method==="PUT"?data:undefined)).status,200);
    assert.equal((await call("interviews/start","POST")).status,503);
    for(const path of ["research-quality/analyze","research-gaps/analyze","documents/audit-structure","citation-consistency/analyze","citation-style-validation/analyze"]){
      const result=await call(path,"POST",{documentText:"Fictional manuscript",manuscriptText:"Fictional manuscript"});
      assert.equal(result.status,200,path);
      assert.equal((await result.json()).privacy.persisted,false);
    }
    for(const name of ["fixture.pdf","fixture.docx","unsafe-path.docx","compression-limit.docx","missing-components.docx"]){
      const form=new FormData();
      form.append("file",new File([await Deno.readFile("apps/api/cloudflare/"+name)],name,{type:name.endsWith(".pdf")?"application/pdf":"application/vnd.openxmlformats-officedocument.wordprocessingml.document"}));
      const res=await call("documents/extract","POST",form);
      const result=await res.json();
      if(name.startsWith("fixture"))assert.equal(result.document?.text,"Fictional manuscript",name+JSON.stringify(result.error));
      else assert.equal(res.status,400,name);
    }
  }finally{globalThis.fetch=original;}
});
