import test from "node:test";
import assert from "node:assert/strict";
import {searchAcademicSources} from "../src/academic-sources.ts";
test("academic discovery maps fictional metadata and rejects invalid requests",async()=>{
 const original=globalThis.fetch;
 let calls=0;
 try {
 globalThis.fetch=async(url,options)=>{
 calls++;
 assert.equal(url.origin,"https://api.crossref.org");
 assert.equal(url.searchParams.get("query"),"fictional topic");
 assert.equal(options.method,"GET");
 return Response.json({message:{"total-results":1,items:[{title:["Fictional paper"],DOI:"10.0000/example",author:[{given:"A",family:"Example"}],published:{"date-parts":[[2020]]}}]}});
 };
 const result=await searchAcademicSources(" fictional topic ",1);
 assert.equal(result.provider,"Crossref");
 assert.equal(result.returnedResults,1);
 assert.equal(result.sources[0].publicationYear,2020);
 await assert.rejects(searchAcademicSources(""));
 await assert.rejects(searchAcademicSources("fictional topic",21));
 assert.equal(calls,1);
 globalThis.fetch=async()=>new Response("",{status:429});
 await assert.rejects(searchAcademicSources("fictional topic"),/busy/);
 } finally {globalThis.fetch=original;}
});
