import { createContext, useContext } from "react";
export type ApiTransport = (path:string,init?:RequestInit)=>Promise<Response>;
export function createApiTransport(getAccessToken:()=>Promise<string|null>,origin="",publishableKey=""):ApiTransport {
  if(origin!==""&&origin!=="https://lntjsetbbnbiisqzhwix.supabase.co/functions/v1/paperpilot"&&origin!=="https://lntjsetbbnbiisqzhwix.supabase.co/functions/v1/paperpilot-interview")throw new Error("Untrusted API origin");
  return async(path,init={})=>{
    if(!/^\/api\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(path))throw new Error("Invalid API route");
    const token=await getAccessToken();
    if(!token)throw new Error("Authentication required");
    const headers=new Headers(init.headers);
    headers.set("Authorization","Bearer "+token);
    if(origin && publishableKey.startsWith("sb_publishable_"))headers.set("apikey",publishableKey);
    return fetch(origin+path,{...init,headers,credentials:"omit",redirect:"error",cache:"no-store"});
  };
}
export const ApiContext=createContext<ApiTransport>((path,init)=>fetch("http://127.0.0.1:4000"+path,init));
export function useApiTransport(){return useContext(ApiContext);}
