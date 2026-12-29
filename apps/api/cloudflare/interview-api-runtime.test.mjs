import assert from "node:assert/strict";
const base="http://127.0.0.1:8796/api/interviews/";
const post=(path,data,token="fixture-a")=>fetch(base+path,{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify(data)});
const receipt=await post("consent",{accepted:true});assert.equal(receipt.status,200);const consent=await receipt.json();
const input={filename:"fixture.pdf",documentText:"Fictional manuscript",consent};
assert.equal((await post("start",input,"invalid")).status,401);
assert.equal((await post("start",{...input,consent:false})).status,403);
const r=await post("start",input);assert.equal(r.status,201);assert.equal(r.headers.get("cache-control"),"no-store");const start=await r.json();
const answer={...start,answer:"Fictional answer",consent};
assert.equal((await post("advance",answer,"fixture-b")).status,403);
assert.equal((await post("advance",{...answer,state:answer.state.replace("Fictional","Modified")})).status,400);
const responses=await Promise.all([post("advance",answer),post("advance",answer)]);assert.deepEqual(responses.map(r=>r.status).sort(),[200,409]);const next=await responses.find(r=>r.status===200).json();assert.equal(JSON.parse(next.state).question,null);
assert.equal((await post("delete",{token:next.token},"fixture-b")).status,404);
assert.equal((await post("delete",{token:next.token})).status,204);
assert.equal((await post("advance",answer)).status,409);

assert.equal((await post("start",{...input,consent:{...consent,proof:"0".repeat(64)}})).status,403);
