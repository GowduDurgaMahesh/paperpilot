import assert from "node:assert/strict";
import {inspectDraft as review} from "../apps/web/src/integrity.ts";
const sentence="The fictional study measured 34.5% improvement in library navigation.";
const body=sentence+" This always works [citation needed]. As an AI language model, I cannot check this. "+sentence+"\nReferences\nAlways 98%.";
const report=review(body);
assert.equal(report.excluded,true);
assert.equal(report.sentences,4);
assert.equal(report.findings.filter(x=>x.rule==="statistic").length,2);
for(const rule of ["placeholder","certainty","assistant","duplicate"])assert.ok(report.findings.some(x=>x.rule===rule),rule);
assert.equal(report.findings.find(x=>x.rule==="duplicate").previous,1);
assert.equal(body.slice(report.findings[0].start,report.findings[0].end),"34.5%");
for(const source of ["[3]","(Fiction, 2025)","Table 2","Figure 1","https://example.org"]){
 assert.equal(review("Rates increased by 23% "+source+".").findings.length,0);
}
assert.equal(review("We recorded 12 percent growth.").findings[0].rule,"statistic");
const repeated=["first","second","third"].map(x=>"We observed the "+x+" group for five days.").join(" ");
assert.equal(review(repeated).findings.filter(x=>x.rule==="opening").length,1);
assert.equal(review("This fictional draft describes a library.").findings.length,0);
assert.throws(()=>review("References\nOnly sources"),/prose/);
assert.throws(()=>review(" ".repeat(50001)),/50,000/);
assert.equal(review("A".repeat(50000)).words,1);
assert.equal(review("As an AI researcher, I study software.").findings.length,0);
assert.equal(review("The table shows 30% growth.").findings.length,1);
console.log("Integrity checks passed");
