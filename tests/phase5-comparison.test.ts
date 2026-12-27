import {describe,it,expect} from "vitest";
import {compareSource,compareLiterature} from "../apps/web/src/source-comparison";
import {localResearch} from "../apps/web/src/ai-research";
describe("phase five",()=>{
 it("reports exact overlap only",()=>{expect(compareSource("one two three four five","one two three four five").overlap).toBe(1);expect(compareSource("short","short").overlap).toBeNull();});
 it("does not verify novelty",()=>{expect(compareLiterature("machine learning",[{title:"Machine",abstract:null,doi:null}])[0]?.status).toBe("requires_literature_review");});
 it("uses local endpoint only",async()=>{const result=await localResearch("topic","question","test",async(url,options)=>{expect(url).toBe("http://127.0.0.1:11434/api/chat");expect(options?.body).toContain("topic");return Response.json({message:{content:"Fictional suggestion"}});});expect(result.verification).toBe("unverified_ai_suggestions");});
 it("rejects unavailable model",async()=>{await expect(localResearch("topic","","test",async()=>new Response("",{status:503}))).rejects.toThrow();});
});
