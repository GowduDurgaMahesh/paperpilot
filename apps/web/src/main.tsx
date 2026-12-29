/// <reference types="vite/client" />
import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import AuthGate from "./AuthGate";
import { createAuthClient } from "./authClient";
import "./styles.css";

const client=createAuthClient(import.meta.env.VITE_SUPABASE_URL,import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);
const localMode=import.meta.env.DEV && import.meta.env.VITE_LOCAL_ONLY==="true";
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    {client ? <AuthGate client={client}/> : localMode ? <App/> : <main className="text-panel"><h1>Paperpilot</h1><p role="alert">Authentication configuration unavailable.</p></main>}
  </React.StrictMode>,
);
