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
 async function logout(){
  setBusy(true);
  try{await api("/api/auth/logout","POST");setStatus("Signed out.");}
  catch{setStatus("Local session cleared; server revocation could not be confirmed.");}
  finally{setToken("");setSaveConsent(false);setBusy(false);}
 }
 if(!enabled)return <div className="notice"><strong>Private accounts</strong><p>Cloud authentication is not configured. Local manuscript tools remain available.</p></div>;
 return <div className="notice"><strong>Private account</strong>{!token?<><p>Sign in with Google. Your manuscript stays local unless you explicitly save it.</p><label><input type="checkbox" checked={consent} onChange={e=>{consentRef.current=e.target.checked;setConsent(e.target.checked);if(!e.target.checked)button.current?.replaceChildren();}}/> I consent to creating a private Paperpilot account if needed.</label><button type="button" className="button button-secondary" disabled={!consent||busy} onClick={start}>Prepare Google Sign-In</button><div ref={button}/></>:<><button type="button" className="button button-secondary" disabled={busy} onClick={logout}>Sign out</button>{manuscript&&<><label>Project title <input value={title} maxLength={300} onChange={e=>setTitle(e.target.value)}/></label><label><input type="checkbox" checked={saveConsent} onChange={e=>setSaveConsent(e.target.checked)}/> Save this manuscript to private cloud storage.</label><button type="button" className="button button-primary" disabled={busy||!saveConsent||!title.trim()||manuscript.length>200000} onClick={save}>Save private project</button></>}</>}<p role="status">{status}</p></div>;
}
