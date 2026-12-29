const origin="https://gowdudurgamahesh.github.io";
export function withCors(backend){
 return {async fetch(request,env){
 const supplied=request.headers.get("Origin");
 const headers={"Vary":"Origin","Cache-Control":"no-store"};
 if(supplied&&supplied!==origin)return new Response(null,{status:403,headers});
 if(supplied===origin)headers["Access-Control-Allow-Origin"]=origin;
 if(request.method==="OPTIONS"){
 if(supplied!==origin||!["GET","POST","PUT","DELETE"].includes(request.headers.get("Access-Control-Request-Method")))return new Response(null,{status:403,headers});
 return new Response(null,{status:204,headers:{...headers,"Access-Control-Allow-Methods":"GET, POST, PUT, DELETE","Access-Control-Allow-Headers":"Authorization, Content-Type","Access-Control-Max-Age":"300"}});
 }
 const response=await backend.fetch(request,env);
 const result=new Headers(response.headers);for(const [k,v] of Object.entries(headers))result.set(k,v);
 return new Response(response.body,{status:response.status,headers:result});
 }};
}
