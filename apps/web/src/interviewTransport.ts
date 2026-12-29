export function createInterviewTransport(getAccessToken:()=>Promise<string|null>){
 return async (path:string,body:unknown):Promise<unknown>=>{
 if(!["consent","start","advance","delete"].includes(path))throw Error("Invalid interview route");
 const token=await getAccessToken();if(!token)throw Error("Authentication required");
 const response=await fetch("/api/interviews/"+path,{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store",redirect:"error",credentials:"omit"});
 if(!response.ok)throw Error("Interview request failed");
 return response.status===204?null:response.json();
 };
}
