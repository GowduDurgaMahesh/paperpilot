import {useEffect,useRef,useState} from "react";
type GIS={initialize:(options:{client_id:string;nonce:string;callback:(response:{credential:string})=>void})=>void;renderButton:(element:HTMLElement,options:{theme:string;size:string})=>void};
const base=import.meta.env.VITE_WORKER_URL as string|undefined;
const client=import.meta.env.VITE_GOOGLE_CLIENT_ID as string|undefined;
const enabled=!!base && /^https:\/\/[a-z0-9.-]+\.workers\.dev$/.test(base) && !!client;
export default function PrivateAccountPanel({manuscript}:{manuscript:string|undefined}){
 const [token,setToken]=useState("");
 const [consent,setConsent]=useState(false);
 const [saveConsent,setSaveConsent]=useState(false);
 const [title,setTitle]=useState("");
 const [status,setStatus]=useState("");
 const [busy,setBusy]=useState(false);
 const [projects,setProjects]=useState<{id:string;title:string}[]>([]);
 const [selected,setSelected]=useState("");
 const [professor,setProfessor]=useState("");
 const [shareConsent,setShareConsent]=useState(false);
 useEffect(()=>{setSaveConsent(false);},[manuscript]);
 const consentRef=useRef(false);
 const button=useRef<HTMLDivElement>(null);
 async function api(path:string,method:string,body?:unknown,credential=token){
  if(!enabled)throw Error("Private accounts are not configured.");
  const response=await fetch(base+path,{method,cache:"no-store",credentials:"omit",headers:{...(body!==undefined?{"Content-Type":"application/json"}:{}),...(credential?{Authorization:"Bearer "+credential}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});
  if(!response.ok)throw Error("Request failed ("+response.status+").");
  return response.json();
 }
 async function start(){
  if(busy||!consent)return;
  setBusy(true);setStatus("");
  try{
   const {nonce}=await api("/api/auth/nonce","POST");
   let google=(window as unknown as {google?:{accounts:{id:GIS}}}).google;
   if(!google){
    await new Promise<void>((resolve,reject)=>{const script=document.createElement("script");script.src="https://accounts.google.com/gsi/client";script.async=true;script.onload=()=>resolve();script.onerror=()=>reject(Error("Google Sign-In unavailable."));document.head.append(script);});
    google=(window as unknown as {google?:{accounts:{id:GIS}}}).google;
   }
   if(!google||!button.current||!client)throw Error("Google Sign-In unavailable.");
   google.accounts.id.initialize({client_id:client,nonce,callback:async response=>{
    if(!consentRef.current)return;
    setBusy(true);
    try{const result=await api("/api/auth/login","POST",{token:response.credential,nonce,acceptRegistration:true},"");if(typeof result.token!=="string"||!/^[a-f0-9]{64}$/.test(result.token))throw Error("Invalid session.");setToken(result.token);setStatus("Signed in.");}
    catch{setStatus("Sign-in failed. Start again.");}finally{setBusy(false);}
   }});
   button.current.replaceChildren();google.accounts.id.renderButton(button.current,{theme:"outline",size:"large"});
  }catch{setStatus("Unable to start sign-in.");}finally{setBusy(false);}
 }
 async function save(){
  if(!token||!saveConsent||!manuscript||!title.trim()||busy)return;
  setBusy(true);
  try{const result=await api("/api/projects","POST",{title,text:manuscript,consent:true});setStatus("Saved private project: "+result.id);setSaveConsent(false);}
  catch{setStatus("Save failed. No successful save confirmed.");}finally{setBusy(false);}
 }
 async function manage(action:string){
 if(busy||!token)return;
 setBusy(true);
 try{
 if(action==="list"){const result=await api("/api/projects","GET");setProjects(result.projects);setStatus("Projects refreshed.");}
 else if(action==="verify"){const result=await api("/api/professor/request","POST");setStatus("Verification: "+result.status);}
 else if(action==="status"){const result=await api("/api/professor/status","GET");setStatus("Verification: "+result.status);}
 else if(selected&&/^[a-f0-9-]{36}$/.test(selected)){
 if(action==="delete"){if(!window.confirm("Permanently delete this project?"))return;await api("/api/projects/"+selected,"DELETE");setProjects(p=>p.filter(x=>x.id!==selected));setSelected("");setStatus("Project deleted.");}
 if(action==="edit"&&saveConsent&&manuscript&&title.trim()){await api("/api/projects/"+selected,"POST",{title,text:manuscript,consent:true});setSaveConsent(false);setStatus("Project updated.");}
 if(action==="share"&&shareConsent&&professor.trim()){await api("/api/projects/"+selected+"/share","POST",{professorId:professor.trim(),consent:true});setShareConsent(false);setStatus("Project shared.");}
 if(action==="revoke"&&professor.trim()){await api("/api/projects/"+selected+"/revoke","POST",{professorId:professor.trim()});setStatus("Sharing revoked.");}
 }
 }catch{setStatus("Operation failed. No successful change confirmed.");}finally{setBusy(false);}
 }
 async function logout(){
  setBusy(true);
  try{await api("/api/auth/logout","POST");setStatus("Signed out.");}
  catch{setStatus("Local session cleared; server revocation could not be confirmed.");}
  finally{setToken("");setSaveConsent(false);setProjects([]);setSelected("");setProfessor("");setShareConsent(false);setBusy(false);}
 }
 if(!enabled)return <section className="notice liquid-account"><div className="liquid-brand"><h2>Your research, your space.</h2><p>Private by design.</p></div><div className="liquid-content"><strong>Private accounts</strong><p>Cloud authentication is not configured. Local manuscript tools remain available.</p></div></section>;
 return <section className="notice liquid-account" data-state={token?"active":"guest"}><div className="liquid-brand"><h2>{token?"Welcome back.":"Your research, your space."}</h2><p>Private by design.</p></div><div className="liquid-content"><strong>Private account</strong>{!token?<><p>Sign in with Google. Your manuscript stays local unless you explicitly save it.</p><label><input type="checkbox" checked={consent} onChange={e=>{consentRef.current=e.target.checked;setConsent(e.target.checked);if(!e.target.checked)button.current?.replaceChildren();}}/> I consent to creating a private Paperpilot account if needed.</label><button type="button" className="button button-secondary" disabled={!consent||busy} onClick={start}>Prepare Google Sign-In</button><div ref={button}/></>:<><button type="button" className="button button-secondary" disabled={busy} onClick={logout}>Sign out</button>{manuscript&&<><label>Project title <input value={title} maxLength={300} onChange={e=>setTitle(e.target.value)}/></label><label><input type="checkbox" checked={saveConsent} onChange={e=>setSaveConsent(e.target.checked)}/> Save this manuscript to private cloud storage.</label><button type="button" className="button button-primary" disabled={busy||!saveConsent||!title.trim()||manuscript.length>200000} onClick={save}>Save private project</button></>}<div><button type="button" disabled={busy} onClick={()=>manage("list")}>Refresh projects</button><label>Saved project <select value={selected} onChange={e=>{setSelected(e.target.value);setShareConsent(false);setSaveConsent(false);}}><option value="">Select project</option>{projects.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label><button type="button" disabled={busy||!selected} onClick={()=>manage("delete")}>Delete project</button><button type="button" disabled={busy||!selected||!saveConsent||!manuscript||!title.trim()} onClick={()=>manage("edit")}>Update selected project</button><label>Verified professor ID <input value={professor} onChange={e=>{setProfessor(e.target.value);setShareConsent(false);}}/></label><label><input type="checkbox" checked={shareConsent} onChange={e=>setShareConsent(e.target.checked)}/> Allow this professor to read the selected project.</label><button type="button" disabled={busy||!selected||!professor.trim()||!shareConsent} onClick={()=>manage("share")}>Share</button><button type="button" disabled={busy||!selected||!professor.trim()} onClick={()=>manage("revoke")}>Revoke sharing</button><button type="button" disabled={busy} onClick={()=>manage("verify")}>Request professor verification</button><button type="button" disabled={busy} onClick={()=>manage("status")}>Check verification</button></div></>}<p role="status">{status}</p></div></section>;
}
