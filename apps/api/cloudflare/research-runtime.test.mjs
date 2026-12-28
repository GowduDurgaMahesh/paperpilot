import test from "node:test";
import assert from "node:assert/strict";
import {analyzeResearchQuality} from "../src/research-quality.ts";
import {analyzeResearchGaps} from "../src/research-gap-analysis.ts";
import {auditDocumentStructure} from "../src/structure-audit.ts";
import {analyzeCitationConsistency} from "../src/citation-consistency.ts";
import {validateCitationStyle} from "../src/citation-style-validation.ts";
const base="http://127.0.0.1:8788";
const text="Abstract\nFictional research.\nIntroduction\nPrior work [1].\nMethods\nSynthetic data.\nResults\nExample findings.\nReferences\n[1] A. Example, Fictional paper, 2020.";
const cases=[
["/api/research-quality/analyze","documentText","report",analyzeResearchQuality],
["/api/research-gaps/analyze","documentText","report",analyzeResearchGaps],
["/api/documents/audit-structure","documentText","audit",auditDocumentStructure],
["/api/citation-consistency/analyze","manuscriptText","result",analyzeCitationConsistency],
["/api/citation-style-validation/analyze","manuscriptText","result",validateCitationStyle]];
async function post(path,body){return fetch(base+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});}
for(const [path,field,key,engine] of cases){
 test(path+" output parity",async()=>{
 const response=await post(path,{[field]:text});
 assert.equal(response.status,200);
 assert.deepEqual(await response.json(),{[key]:engine(text),privacy:{persisted:false,storage:"memory_only",externalServicesUsed:false}});
 assert.equal((await post(path,{[field]:" "})).status,400);
 assert.equal((await fetch(base+path)).status,405);
 });
}
test("academic discovery rejects invalid query without external request",async()=>{
 assert.equal((await post("/api/academic-sources/search",{query:""})).status,400);
 assert.equal((await post("/api/academic-sources/search",{query:"fictional",limit:21})).status,400);
});
test("body size limit",async()=>{
 assert.equal((await post(cases[0][0],{documentText:"x".repeat(3145729)})).status,413);
});
