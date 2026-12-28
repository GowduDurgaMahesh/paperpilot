import {lookupSession,type SessionDatabase} from "./session";
export async function privateRoute(request:Request,db:SessionDatabase):Promise<Response>{
 const reply=(status:number,body:unknown)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
 try{
 const token=request.headers.get("Authorization")?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
 if(!token)return reply(401,{error:"AUTHENTICATION_REQUIRED"});
 const session=await lookupSession(db,token,Math.floor(Date.now()/1000));
 if(!session)return reply(401,{error:"INVALID_SESSION"});
 const owner=session.profile_id,path=new URL(request.url).pathname,method=request.method;
 if(path==="/api/profile"&&method==="GET")return reply(200,await db.prepare("SELECT id,full_name,institution FROM profiles WHERE id=?").bind(owner).first());
 if(path==="/api/professor/request"&&method==="POST"){
 await db.prepare("INSERT INTO professor_verifications(profile_id) VALUES (?) ON CONFLICT(profile_id) DO NOTHING").bind(owner).run();
 return reply(200,await db.prepare("SELECT status FROM professor_verifications WHERE profile_id=?").bind(owner).first());
 }
 if(path==="/api/projects"&&method==="GET"){
 const result=await db.prepare("SELECT id,title,updated_at FROM projects WHERE user_id=? ORDER BY updated_at DESC,id LIMIT 100").bind(owner).all();
 return reply(200,{projects:result.results});
 }
 if(path==="/api/professor/status"&&method==="GET")return reply(200,await db.prepare("SELECT status FROM professor_verifications WHERE profile_id=?").bind(owner).first()||{status:"not_requested"});
 if(path==="/api/shared-projects"&&method==="GET"){
 const result=await db.prepare("SELECT p.id,p.title,p.updated_at FROM projects p JOIN project_shares s ON s.project_id=p.id JOIN professor_verifications v ON v.profile_id=s.professor_id WHERE s.professor_id=? AND v.status='verified' ORDER BY p.updated_at DESC,p.id LIMIT 100").bind(owner).all();
 return reply(200,{projects:result.results});
 }
 const match=path.match(/^\/api\/projects\/([a-f0-9-]{36})(?:\/(share|revoke))?$/);
 if(method==="GET"&&match&&!match[2]){
 const project=await db.prepare("SELECT id,title,abstract,full_text,status FROM projects WHERE id=? AND (user_id=? OR EXISTS(SELECT 1 FROM project_shares s JOIN professor_verifications v ON v.profile_id=s.professor_id WHERE s.project_id=projects.id AND s.professor_id=? AND v.status='verified'))").bind(match[1],owner,owner).first();
 return project?reply(200,project):reply(404,{error:"NOT_FOUND"});
 }
 if(method==="DELETE"&&match&&!match[2]){
 const result=await db.prepare("DELETE FROM projects WHERE id=? AND user_id=?").bind(match[1],owner).run();
 return reply(result.meta.changes?200:404,{deleted:result.meta.changes===1});
 }
 if(method!=="POST")return reply(405,{error:"METHOD_NOT_ALLOWED"});
 if(!request.body||request.headers.get("Content-Type")?.split(";")[0]!=="application/json")return reply(415,{error:"INVALID_CONTENT_TYPE"});
 const reader=request.body.getReader();let raw="",size=0;const decoder=new TextDecoder("utf-8",{fatal:true});
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>2200000){await reader.cancel();return reply(413,{error:"REQUEST_TOO_LARGE"});}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();}finally{reader.releaseLock();}
 let body;try{body=JSON.parse(raw);}catch{return reply(400,{error:"INVALID_JSON"});}
 if(path==="/api/profile"){
 if(typeof body?.fullName!=="string"||body.fullName.length>200||typeof body.institution!=="string"||body.institution.length>300)return reply(400,{error:"INVALID_PROFILE"});
 await db.prepare("UPDATE profiles SET full_name=?,institution=? WHERE id=?").bind(body.fullName.trim(),body.institution.trim(),owner).run();
 return reply(200,{updated:true});
 }
 if(match&&!match[2]){
 if(body?.consent!==true||typeof body.title!=="string"||!body.title.trim()||body.title.length>300||typeof body.text!=="string"||body.text.length>200000)return reply(400,{error:"INVALID_PROJECT"});
 const result=await db.prepare("UPDATE projects SET title=?,full_text=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND user_id=?").bind(body.title.trim(),body.text,match[1],owner).run();
 return reply(result.meta.changes?200:404,{updated:result.meta.changes===1});
 }
 if(path==="/api/projects"){
 if(body?.consent!==true||typeof body.title!=="string"||!body.title.trim()||body.title.length>300||typeof body.text!=="string"||body.text.length>200000)return reply(400,{error:"INVALID_PROJECT"});
 const id=crypto.randomUUID();
 await db.prepare("INSERT INTO projects(id,user_id,title,full_text) VALUES (?,?,?,?)").bind(id,owner,body.title.trim(),body.text).run();
 return reply(201,{id});
 }
 if(match&&match[2]&&typeof body?.professorId==="string"&&body.professorId.length<=100){
 if(match[2]==="share"){
 if(body.consent!==true)return reply(400,{error:"CONSENT_REQUIRED"});
 const result=await db.prepare("INSERT INTO project_shares(project_id,professor_id) SELECT p.id,v.profile_id FROM projects p,professor_verifications v WHERE p.id=? AND p.user_id=? AND v.profile_id=? AND v.status='verified' ON CONFLICT DO NOTHING").bind(match[1],owner,body.professorId).run();
 return reply(result.meta.changes?200:409,{shared:result.meta.changes===1});
 }
 const result=await db.prepare("DELETE FROM project_shares WHERE project_id=? AND professor_id=? AND EXISTS(SELECT 1 FROM projects WHERE id=? AND user_id=?)").bind(match[1],body.professorId,match[1],owner).run();
 return reply(result.meta.changes?200:404,{revoked:result.meta.changes===1});
 }
 return reply(404,{error:"NOT_FOUND"});
 }catch{return reply(503,{error:"REQUEST_FAILED"});}
}
