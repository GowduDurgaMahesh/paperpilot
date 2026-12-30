import { ApiContext, createApiTransport } from "./apiTransport";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import type { createAuthClient } from "./authClient";
import ProfessorReview from "./ProfessorReview";
import App from "./App";

type Client = NonNullable<ReturnType<typeof createAuthClient>>;
export default function AuthGate({client,previewOnly=false}:{client:Client;previewOnly?:boolean}) {
  const [session,setSession]=useState<Session|null>(null);
  const [ready,setReady]=useState(false);
  const [register,setRegister]=useState(false);
  const [recovery,setRecovery]=useState(false);
  const [changePassword,setChangePassword]=useState(false);
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const lock=useRef(false);
  useEffect(()=>{
    const {data:{subscription}}=client.auth.onAuthStateChange((event,next)=>{
      if(event==="PASSWORD_RECOVERY")setChangePassword(true);
      setSession(next && next.user.is_anonymous === false ? next : null);
      setReady(true);
    });
    return ()=>subscription.unsubscribe();
  },[client]);
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(lock.current)return;
    lock.current=true;setBusy(true);setMessage("");
    try{
      if(recovery){
        const {error}=await client.auth.resetPasswordForEmail(email.trim(),{redirectTo:window.location.origin+window.location.pathname});
        if(error) {setMessage("Recovery email could not be requested. Please try again later.");return;}
        setMessage("If recovery is available for this account, check your email for a reset link.");
        return;
      }
      const result=register?await client.auth.signUp({email:email.trim(),password,options:{emailRedirectTo:window.location.origin+window.location.pathname}}):await client.auth.signInWithPassword({email:email.trim(),password});
      if(result.error) setMessage("Authentication unsuccessful. Check your details or try again later.");
      else if(register&&!result.data.session) setMessage("Check your email for verification, then return here to sign in.");
    }catch{setMessage("Authentication unavailable. Try again later.");}
    finally{setPassword("");setBusy(false);lock.current=false;}
  }
  async function updatePassword(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(lock.current)return;
    lock.current=true;setBusy(true);setMessage("");
    try{const {error}=await client.auth.updateUser({password});if(error)setMessage("Password update failed. Please retry.");else{setChangePassword(false);setMessage("Password updated.");}}
    catch{setMessage("Password update unavailable.");}
    finally{setPassword("");setBusy(false);lock.current=false;}
  }
  async function logout(){
    if(lock.current)return;
    lock.current=true;setBusy(true);setMessage("");
    try{const {error}=await client.auth.signOut({scope:"local"});if(error)setMessage("Sign-out failed. Please retry.");else {setSession(null);setChangePassword(false);setPassword("");}}
    catch{setMessage("Sign-out failed. Please retry.");}
    finally{setBusy(false);lock.current=false;}
  }
  if(!ready)return <p role="status">Checking session…</p>;
  if(session && changePassword)return <main className="text-panel"><h1>Update password</h1><form onSubmit={updatePassword}><label>New password <input type="password" autoComplete="new-password" minLength={8} required value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="button button-primary" disabled={busy}>Update password</button></form><button className="button button-secondary" disabled={busy} onClick={()=>{setPassword("");void logout();}}>Sign out</button><p role="status">{message}</p></main>;
  if(session && previewOnly)return <main className="text-panel"><h1>Paperpilot</h1><h2>Authentication test preview</h2><p role="status">Signed in successfully.</p><p>Research processing and manuscript uploads are disabled on this preview. Do not upload personal or unpublished research here.</p><button className="button button-secondary" disabled={busy} onClick={()=>{setPassword("");setChangePassword(true);}}>Change password</button><button className="button button-secondary" disabled={busy} onClick={()=>void logout()}>Sign out</button><p role="status">{message}</p></main>;
  if(session){const accountId=session.user.id;const getAccessToken=async()=>{const {data,error}=await client.auth.getSession();return !error&&data.session?.user.id===accountId&&data.session.user.is_anonymous===false?data.session.access_token:null;};return <ApiContext.Provider value={createApiTransport(getAccessToken,import.meta.env.VITE_API_ORIGIN??"",import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY)}><div className="text-panel"><button className="button button-secondary" disabled={busy} onClick={()=>void logout()}>Sign out</button><button className="button button-secondary" disabled={busy} onClick={()=>{setPassword("");setChangePassword(true);}}>Change password</button><p role="status">{message}</p></div><App review={<ProfessorReview key={accountId} client={client} account={accountId}/>} privateProjects key={accountId} {...(import.meta.env.VITE_INTERVIEW_ENABLED==="true" && import.meta.env.VITE_INTERVIEW_PROVIDER ? {interview:{accountId,getAccessToken,providerLabel:import.meta.env.VITE_INTERVIEW_PROVIDER}} : {})}/></ApiContext.Provider>;}
  return <main className="text-panel"><h1>Paperpilot</h1><h2>{recovery?"Recover account":register?"Create account":"Sign in"}</h2><form onSubmit={submit}>
    <label>Email <input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label>
    {!recovery && <label>Password <input type="password" autoComplete={register?"new-password":"current-password"} minLength={8} required value={password} onChange={e=>setPassword(e.target.value)}/></label>}
    <button className="button button-primary" disabled={busy} type="submit">{recovery?"Send reset link":register?"Register":"Sign in"}</button>
  </form><button className="button button-secondary" disabled={busy} onClick={()=>{setRegister(!register);setRecovery(false);setPassword("");setMessage("");}}>{register?"Already registered? Sign in":"Create an account"}</button><button className="button button-secondary" disabled={busy} onClick={()=>{setRecovery(!recovery);setRegister(false);setPassword("");setMessage("");}}>{recovery?"Return to sign in":"Forgot password?"}</button><p role="status">{message}</p></main>;
}
