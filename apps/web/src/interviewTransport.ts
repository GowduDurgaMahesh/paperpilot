import { createApiTransport } from "./apiTransport";
export function createInterviewTransport(getAccessToken:()=>Promise<string|null>,origin="",key=""){
 const api=createApiTransport(getAccessToken,origin,key);
 return async (path:string,body:unknown):Promise<unknown>=>{
 if(!["consent","start","advance","delete"].includes(path))throw Error("Invalid interview route");
 const response=await api("/api/interviews/"+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store",redirect:"error",credentials:"omit"});
 if(!response.ok)throw Error("Interview request failed");
 return response.status===204?null:response.json();
 };
}
