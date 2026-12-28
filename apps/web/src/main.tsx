import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";
import "./liquid.css";
import "./vintage-dark.css";

function ThemeApp(){
 const [dark,setDark]=React.useState(()=>{try{return localStorage.getItem("paperpilot-theme")==="dark";}catch{return false;}});
 React.useLayoutEffect(()=>{document.documentElement.dataset.theme=dark?"dark":"light";try{localStorage.setItem("paperpilot-theme",dark?"dark":"light");}catch{}},[dark]);
 return <><App/><button type="button" className="button button-secondary theme-toggle" aria-pressed={dark} onClick={()=>setDark(v=>!v)}>{dark?"Light mode":"Dark mode"}</button></>;
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ThemeApp />
  </React.StrictMode>,
);
