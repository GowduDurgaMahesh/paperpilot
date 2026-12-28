import {describe,it,expect} from "vitest";
import {screenEvidence} from "../apps/web/src/evidence-assessment";
describe("evidence screening",()=>{
 it("identifies absent numerical expressions",()=>{expect(screenEvidence("Accuracy reached 95%","Accuracy reached 80%").unmatchedNumbers).toEqual(["95%"]);});
 it("never verifies a matching claim",()=>{expect(screenEvidence("Accuracy reached 95%","Accuracy reached 95%").status).toBe("requires_human_review");});
 it("flags absent evidence",()=>{expect(screenEvidence("A research claim","").status).toBe("missing_evidence");});
});
