import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {createProject,listProjects,updateProject,deleteProject} from "./project-management.mjs";
test("project CRUD enforces owner identity and atomic audit writes",async()=>{
 const sql=new DatabaseSync(":memory:");
 try{
 sql.exec("PRAGMA foreign_keys=ON; CREATE TABLE profiles(id TEXT PRIMARY KEY,full_name TEXT NOT NULL DEFAULT 'Researcher'); CREATE TABLE projects(id TEXT PRIMARY KEY,user_id TEXT REFERENCES profiles(id),title TEXT,abstract TEXT,full_text TEXT,status TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP,updated_at TEXT DEFAULT CURRENT_TIMESTAMP); CREATE TABLE audit_logs(id TEXT PRIMARY KEY,project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,action TEXT); INSERT INTO profiles(id) VALUES('a'),('b');");
 const db={prepare(query){return {bind(...args){return {run:()=>({meta:{changes:sql.prepare(query).run(...args).changes}}),first:()=>sql.prepare(query).get(...args)??null,all:()=>({results:sql.prepare(query).all(...args)})};}};},async batch(statements){sql.exec("BEGIN");try{const result=statements.map(s=>s.run());sql.exec("COMMIT");return result;}catch(e){sql.exec("ROLLBACK");throw e;}}};
 const a={sub:"a"},b={sub:"b"},input={title:"Fictional",abstract:"Example",full_text:"Synthetic text",status:"draft",user_id:"b"};
 const project=await createProject(db,a,input);
 assert.equal((await listProjects(db,a)).length,1);
 assert.equal((await listProjects(db,b)).length,0);
 assert.equal(await updateProject(db,b,project,input),false);
 assert.equal(await deleteProject(db,b,project),false);
 assert.equal(await updateProject(db,a,project,{...input,title:"Updated"}),true);
 assert.equal((await listProjects(db,a))[0].title,"Updated");
 assert.equal(sql.prepare("SELECT count(*) AS n FROM audit_logs").get().n,2);
 await assert.rejects(createProject(db,null,input),TypeError);
 assert.equal(await deleteProject(db,a,project),true);
 assert.equal(sql.prepare("SELECT count(*) AS n FROM audit_logs").get().n,0);
 }finally{sql.close();}
});
