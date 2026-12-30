const origin = "https://gowdudurgamahesh.github.io";
const cors = {
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  Vary: "Origin",
};
const fail = (error: string, status: number) => Response.json({error}, {status});

async function route(request: Request) {
  const source = request.headers.get("origin");
  if (source && source !== origin) return fail("FORBIDDEN",403);
  if (request.method === "OPTIONS") return new Response(null,{status:204});
  const path = new URL(request.url).pathname.replace(/^\/(?:functions\/v1\/)?paperpilot-interview(?=\/)/,"");
  if (path === "/api/health" && request.method === "GET") return Response.json({ok:true});
  if(path!=="/api/interviews/next")return fail("NOT_FOUND",404);
  if(request.method!=="POST")return fail("METHOD_NOT_ALLOWED",405);
  const authorization = request.headers.get("authorization");
  if (!authorization || !/^Bearer [^\s]+$/i.test(authorization)) return fail("UNAUTHORIZED",401);
  const base = Deno.env.get("SUPABASE_URL");
  const apikey = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}").default
    || Deno.env.get("SUPABASE_ANON_KEY");
  if (!base || !apikey) return fail("UNAVAILABLE",503);
  const headers = {authorization, apikey};
  // Verify the active user with Auth before reading any manuscript or project data.
  const auth = await fetch(base+"/auth/v1/user", {headers, redirect:"error", signal:AbortSignal.timeout(8000)});
  if (!auth.ok) return auth.status >= 500 ? fail("UNAVAILABLE",503) : fail("UNAUTHORIZED",401);
  const user = await auth.json();
  if (!user.id || user.role !== "authenticated" || user.is_anonymous !== false) return fail("UNAUTHORIZED",401);
  if(request.headers.get("content-type")?.split(";")[0]?.trim()!=="application/json")return fail("EXPECTED_JSON",415);
  const reader=request.body?.getReader();
  if(!reader)return fail("INVALID_BODY",400);
  let payload;
  try {
    let size=0,raw="";
    const decoder=new TextDecoder("utf-8",{fatal:true});
    for (;;) {
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.length;
      if(size>8192){void reader.cancel();return fail("LIMIT",413);}
      raw+=decoder.decode(value,{stream:true});
    }
    payload=JSON.parse(raw+decoder.decode());
  } catch {return fail("INVALID_BODY",400);}
  const {turn,input,consent}=payload??{};
  if(!Number.isInteger(turn)||turn<0||turn>=anchors.length||
    typeof input!=="string"||!input.trim()||input.length>1200)return fail("INVALID_INPUT",400);
  if(consent?.accepted!==true||consent.provider!=="gte-small"||consent.policy!=="interview-v1"||
    !Number.isSafeInteger(consent.at)||consent.at>Date.now()+60000||Date.now()-consent.at>=1800000)
    return fail("CONSENT_REQUIRED",403);
  const quota=await fetch(base+"/rest/v1/rpc/reserve_paperpilot_interview",{
    method:"POST",headers:{...headers,"Content-Type":"application/json"},body:"{}",
    redirect:"error",signal:AbortSignal.timeout(6000)
  });
  if(!quota.ok)return fail("QUOTA_UNAVAILABLE",503);
  if(await quota.json()!==true)return fail("DAILY_LIMIT",429);
  const model=new Supabase.ai.Session("gte-small");
  const vector=async(value:string)=>{
    const result=Array.from(await model.run(value,{mean_pool:true,normalize:true}));
    if(result.length!==384||!result.every(Number.isFinite)||!result.some(x=>x!==0))throw Error();
    return result;
  };
  const context=await vector(input.trim());
  const scores=[];
  for(const anchor of anchors[turn]){
    const candidate=await vector(anchor);
    scores.push(context.reduce((sum,x,i)=>sum+x*candidate[i],0));
  }
  return Response.json({turn,choice:scores[1]>scores[0]?1:0,model:"gte-small",persisted:false});
}

const anchors=[
 ["The research objective, gap in prior studies and novel contribution of the paper.",
  "Experimental design, data collection, sampling and comparison methods."],
 ["Quantitative results, statistical uncertainty, measurements and evidence.",
  "Assumptions, alternative explanations, systematic bias and confounding factors."],
 ["Scope, generalization, study limitations and conditions where findings may fail.",
  "Reproducibility, independent replication, future experiments and validation."]
];
declare const Supabase:{ai:{Session:new(model:string)=>{run:(text:string,options:{mean_pool:boolean;normalize:boolean})=>Promise<number[]>}}};
export async function handle(request: Request) {
  const response = await route(request).catch(()=>fail("UNAVAILABLE",503));
  for (const [name,value] of Object.entries(cors)) response.headers.set(name,value);
  return response;
}

