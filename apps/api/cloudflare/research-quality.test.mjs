import test from "node:test";
import assert from "node:assert/strict";
import { analyzeResearchQuality } from "../src/research-quality.ts";
test("existing quality engine runs with fictional manuscript",()=>{
 const text="Abstract\nFictional study.\nIntroduction\nBackground.\nMethods\nSynthetic observations.\nResults\nExample results.\nDiscussion\nExample discussion.\nConclusion\nExample conclusion.\nReferences\nExample reference.";
 const result=analyzeResearchQuality(text);
 assert.equal(result.reportType,"research_quality_review");
 assert.equal(result.method,"transparent_text_heuristics");
 assert.ok(result.findings.length>0);
 assert.ok(result.limitations.length>0);
 assert.deepEqual(analyzeResearchQuality(text),result);
});
test("incomplete manuscript returns review findings",()=>{
 const result=analyzeResearchQuality("Fictional short manuscript.");
 assert.ok(result.summary.needsReview>0);
});
