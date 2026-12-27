const ENDPOINT = "https://www.googleapis.com/oauth2/v3/certs";
type Key = JsonWebKey & {kid:string};
export class GoogleKeys {
 private keys: Key[] = [];
 private expires = 0;
 private pending?: Promise<void>;
 constructor(private readonly request: typeof fetch = fetch, private readonly clock = Date.now) {}
 async get(): Promise<readonly Key[]> {
  if (this.clock() < this.expires) return this.keys.map(k=>({...k}));
  if (!this.pending) this.pending = this.refresh().finally(()=>{this.pending=undefined;});
  await this.pending;
  return this.keys.map(k=>({...k}));
 }
 private async refresh() {
  const response = await this.request(ENDPOINT,{redirect:"error",signal:AbortSignal.timeout(5000),headers:{Accept:"application/json"}});
  if (!response.ok || !response.body) throw new Error("SIGNING_KEYS_UNAVAILABLE");
  const reader=response.body.getReader();
  const decoder=new TextDecoder("utf-8",{fatal:true});
  let size=0, raw="";
  try {
   while(true){
    const {done,value}=await reader.read();
    if(done) break;
    size+=value.byteLength;
    if(size>65536){await reader.cancel();throw new Error("SIGNING_KEYS_UNAVAILABLE");}
    raw+=decoder.decode(value,{stream:true});
   }
   raw+=decoder.decode();
  } finally {reader.releaseLock();}
  const body=JSON.parse(raw) as {keys?:unknown};
  if(!Array.isArray(body?.keys)||body.keys.length>32) throw new Error("SIGNING_KEYS_UNAVAILABLE");
  const keys:Key[]=body.keys.filter((k):k is Key=>!!k && typeof k==="object" && k.kty==="RSA" && typeof k.kid==="string" && k.kid.length>0 && k.kid.length<=255 && typeof k.n==="string" && typeof k.e==="string" && (k.alg===undefined||k.alg==="RS256") && (k.use===undefined||k.use==="sig")).map(k=>({kty:"RSA",kid:k.kid,n:k.n,e:k.e,alg:"RS256",use:"sig"}));
  if(!keys.length||new Set(keys.map(k=>k.kid)).size!==keys.length) throw new Error("SIGNING_KEYS_UNAVAILABLE");
  const cache=response.headers.get("Cache-Control")||"";
  const match=cache.match(/(?:^|,)\s*max-age=(\d+)(?:\s*,|$)/i);
  const age=Number(response.headers.get("Age")||0);
  const ttl=/(?:^|,)\s*(?:no-store|no-cache)(?:\s*,|$)/i.test(cache)?0:Math.max(0,Math.min(3600,match?Number(match[1])-Math.max(0,Number.isFinite(age)?age:0):60));
  this.keys=keys;
  this.expires=this.clock()+ttl*1000;
 }
}
