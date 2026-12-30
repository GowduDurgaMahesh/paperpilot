import {createApiTransport} from "./apiTransport";

export function createInterviewTransport(getToken:()=>Promise<string|null>,origin:string,key:string){
  if(origin!=="https://lntjsetbbnbiisqzhwix.supabase.co/functions/v1/paperpilot")throw Error("Unexpected interview origin");
  const api=createApiTransport(getToken,origin+"-interview",key);
  return async(turn:number,input:string,at:number,signal:AbortSignal):Promise<0|1>=>{
    const response=await api("/api/interviews/next",{
      method:"POST",signal,headers:{"Content-Type":"application/json"},
      body:JSON.stringify({turn,input,consent:{accepted:true,provider:"gte-small",policy:"interview-v1",at}})
    });
    if(!response.ok)throw new Error(String(response.status));
    const data=await response.json();
    if(data.model!=="gte-small"||data.turn!==turn||data.persisted!==false||(data.choice!==0&&data.choice!==1))throw Error("Invalid ranking");
    return data.choice;
  };
}
