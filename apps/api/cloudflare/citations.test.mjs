import test from "node:test";
import assert from "node:assert/strict";
import {analyzeCitationConsistency} from "../src/citation-consistency.ts";
import {validateCitationStyle} from "../src/citation-style-validation.ts";
const text="Fictional findings [1] and [2].\nReferences\n[1] A. Example, Fictional title, 2020.\n[3] B. Example, Another title, 2021.\n[3] C. Example, Third title, 2022.";
test("citation consistency detects matched, missing, uncited and duplicate numbers",()=>{
 const r=analyzeCitationConsistency(text);
 assert.equal(r.citationStyle,"numbered");
 assert.deepEqual(r.matchedNumbers,[1]);
 for(const code of ["MISSING_REFERENCE","UNCITED_REFERENCE","DUPLICATE_REFERENCE"])assert.ok(r.findings.some(f=>f.code===code));
 assert.ok(r.limitations.length>0);
});
test("style validation detects numbering gaps and duplicates",()=>{
 const r=validateCitationStyle(text);
 assert.equal(r.selectedStyle,"numbered");
 assert.equal(r.detectedReferenceCount,3);
 assert.ok(r.findings.some(f=>f.code==="NUMBERING_GAP"&&f.referenceNumber===2));
 assert.ok(r.findings.some(f=>f.code==="DUPLICATE_REFERENCE_NUMBER"&&f.referenceNumber===3));
 assert.ok(r.limitations.length>0);
});
