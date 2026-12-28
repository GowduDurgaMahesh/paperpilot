function owner(identity){
 if(typeof identity?.sub!=="string"||!identity.sub.trim())throw new TypeError("Authenticated identity required");
 return identity.sub;
}
function id(value){if(typeof value!=="string"||!value.trim()||value.length>256)throw new TypeError("Invalid project ID");return value;}
function fields(input){
 if(typeof input?.title!=="string"||!input.title.trim()||input.title.trim().length>300||typeof input.abstract!=="string"||input.abstract.length>200000||!(input.full_text===null||typeof input.full_text==="string"&&input.full_text.length<=2000000)||!["draft","submitted"].includes(input.status))throw new TypeError("Invalid project fields");
 return [input.title.trim(),input.abstract,input.full_text,input.status];
}
export async function listProjects(db,identity){
 return (await db.prepare("SELECT id,title,abstract,status,created_at,updated_at FROM projects WHERE user_id=? ORDER BY updated_at DESC,id LIMIT 100").bind(owner(identity)).all()).results;
}
export async function createProject(db,identity,input){
 const user=owner(identity), values=fields(input), project=crypto.randomUUID();
 await db.batch([
 db.prepare("INSERT INTO profiles(id,full_name) VALUES(?,?) ON CONFLICT(id) DO NOTHING").bind(user,"Researcher"),
 db.prepare("INSERT INTO projects(id,user_id,title,abstract,full_text,status) VALUES(?,?,?,?,?,?)").bind(project,user,...values),
 db.prepare("INSERT INTO audit_logs(id,project_id,action) VALUES(?,?,?)").bind(crypto.randomUUID(),project,"create")
 ]);
 return project;
}
export async function updateProject(db,identity,projectId,input){
 const user=owner(identity), project=id(projectId), values=fields(input);
 const result=await db.batch([
 db.prepare("UPDATE projects SET title=?,abstract=?,full_text=?,status=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND user_id=?").bind(...values,project,user),
 db.prepare("INSERT INTO audit_logs(id,project_id,action) SELECT ?,id,'update' FROM projects WHERE id=? AND user_id=?").bind(crypto.randomUUID(),project,user)
 ]);
 return result[0].meta.changes===1;
}
export async function deleteProject(db,identity,projectId){
 const result=await db.prepare("DELETE FROM projects WHERE id=? AND user_id=? RETURNING id").bind(id(projectId),owner(identity)).first();
 return result!==null&&result!==undefined;
}
