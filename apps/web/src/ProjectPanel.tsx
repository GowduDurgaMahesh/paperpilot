import {useRef,useState} from "react";
import {useApiTransport} from "./apiTransport";
type Project={id:string;title:string;abstract:string;full_text:string|null;status:"draft"|"submitted"};
export default function ProjectPanel({manuscript}:{manuscript:string|null}){
 const request=useApiTransport(),lock=useRef(false);
 const [projects,setProjects]=useState<Project[]>([]),[selected,setSelected]=useState<Project|null>(null),[title,setTitle]=useState(""),[abstract,setAbstract]=useState(""),[body,setBody]=useState(""),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 async function run(action:()=>Promise<void>){if(lock.current)return;lock.current=true;setBusy(true);setMessage("");try{await action();}catch{setMessage("Project operation failed. Please retry.");}finally{lock.current=false;setBusy(false);}}
 async function call(path:string,init?:RequestInit){const r=await request(path,init);if(!r.ok)throw Error("Project request failed");return r.json();}
 async function refresh(){const data=await call("/api/projects");setProjects(data.projects);}
 function clear(){setSelected(null);setTitle("");setAbstract("");setBody("");}
 return <section className="text-panel"><h2>Private saved projects</h2><p>Nothing is saved automatically. Saving stores the text in your private account until you delete it.</p>
 <button className="button button-secondary" disabled={busy} onClick={()=>void run(refresh)}>Refresh saved projects</button>
 {projects.map(p=><div key={p.id}><button className="button button-secondary" disabled={busy} onClick={()=>void run(async()=>{const {project}=await call("/api/projects/"+p.id);setSelected(project);setTitle(project.title);setAbstract(project.abstract);setBody(project.full_text??"");})}>{p.title}</button></div>)}
 <form onSubmit={e=>{e.preventDefault();void run(async()=>{const data=await call("/api/projects"+(selected?"/"+selected.id:""),{method:selected?"PUT":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({title,abstract,full_text:body||null,status:selected?.status??"draft"})});if(!selected)setSelected({id:data.id,title,abstract,full_text:body||null,status:"draft"});setMessage("Project saved.");await refresh();});}}>
 <label>Title<input required maxLength={300} value={title} disabled={busy} onChange={e=>setTitle(e.target.value)}/></label>
 <label>Abstract<textarea maxLength={200000} value={abstract} disabled={busy} onChange={e=>setAbstract(e.target.value)}/></label>
 <label>Manuscript text<textarea maxLength={2000000} value={body} disabled={busy} onChange={e=>setBody(e.target.value)}/></label>
 <button type="button" className="button button-secondary" disabled={busy||!manuscript} onClick={()=>setBody(manuscript??"")}>Copy extracted text into project</button>
 <button className="button button-primary" disabled={busy||!title.trim()}>{selected?"Update project":"Save new project"}</button>
 <button type="button" className="button button-secondary" disabled={busy} onClick={clear}>New project</button>
 {selected&&<button type="button" className="button button-secondary" disabled={busy} onClick={()=>{if(window.confirm("Permanently delete this saved project and revoke all shared versions?"))void run(async()=>{await call("/api/projects/"+selected.id,{method:"DELETE"});clear();setMessage("Project deleted.");await refresh();});}}>Delete project</button>}
 </form><p role="status">{message}</p></section>;
}
