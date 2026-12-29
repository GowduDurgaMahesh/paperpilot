/// <reference types="vite/client" />
import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import AuthGate from "./AuthGate";
import { createAuthClient } from "./authClient";
import "./styles.css";
import "./liquid.css";
import "./vintage-dark.css";

function ThemeApp(){
  const [dark,setDark]=React.useState(()=>{try{return localStorage.getItem("paperpilot-theme")==="dark";}catch{return false;}});
  React.useLayoutEffect(()=>{
    document.documentElement.dataset.theme=dark?"dark":"light";
    try{localStorage.setItem("paperpilot-theme",dark?"dark":"light");}catch{}
  },[dark]);
  const client=React.useMemo(()=>createAuthClient(import.meta.env.VITE_SUPABASE_URL,import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY),[]);
  const localMode=import.meta.env.DEV && import.meta.env.VITE_LOCAL_ONLY==="true";
  return <React.StrictMode>
    {client ? <AuthGate client={client} previewOnly={import.meta.env.VITE_AUTH_PREVIEW_ONLY==="true"}/> : localMode ? <App/> : <main className="text-panel"><h1>Paperpilot</h1><p role="alert">Authentication configuration unavailable.</p></main>}
    <button type="button" className="button button-secondary theme-toggle" aria-pressed={dark} onClick={()=>setDark(v=>!v)}>{dark?"Light mode":"Dark mode"}</button>
  </React.StrictMode>;
}
createRoot(document.getElementById("root")!).render(<ThemeApp/>);
