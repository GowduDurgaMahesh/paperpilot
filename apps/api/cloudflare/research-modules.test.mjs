import test from "node:test";
import assert from "node:assert/strict";
import {analyzeResearchGaps} from "../src/research-gap-analysis.ts";
import {auditDocumentStructure} from "../src/structure-audit.ts";
test("gap analysis preserves verification limitations and deterministic output",()=>{
 const input="This study has several limitations. Future research should examine larger samples.";
 const report=analyzeResearchGaps(input);
 assert.equal(report.reportType,"research_gap_analysis");
 assert.equal(report.verification,"not_verified_against_literature");
 assert.equal(report.summary.candidateCount,report.candidates.length);
 assert.ok(report.limitations.length>0);
 for(const candidate of report.candidates)assert.equal(candidate.verificationStatus,"requires_literature_review");
 assert.deepEqual(analyzeResearchGaps(input),report);
});
test("structure audit detects headings and reports missing sections",()=>{
 const report=auditDocumentStructure("Abstract\nFictional text.\nIntroduction\nExample.");
 assert.equal(report.auditType,"document_structure");
 assert.equal(report.method,"heading_detection");
 assert.ok(report.detectedCount>=2);
 assert.ok(report.notDetectedCount>0);
 assert.equal(report.detectedCount+report.notDetectedCount,report.checks.length);
 assert.ok(report.limitations.length>0);
});
