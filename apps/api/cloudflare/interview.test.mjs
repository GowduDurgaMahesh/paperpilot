import test from "node:test";
import assert from "node:assert/strict";
import {InterviewService} from "../src/interview-service.ts";
test("unconfigured interview provider fails closed",async()=>{
 const service=new InterviewService(null);
 await assert.rejects(service.start("fictional.pdf","Fictional manuscript"),{code:"AI_PROVIDER_NOT_CONFIGURED"});
 assert.throws(()=>service.get("missing"),{code:"INTERVIEW_SESSION_NOT_FOUND"});
 await assert.rejects(service.submitAnswer("missing","Fictional answer"),{code:"INTERVIEW_SESSION_NOT_FOUND"});
 assert.equal(service.delete("missing"),false);
});
