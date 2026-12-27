import {describe,it,expect} from "vitest";
import {normalizeSources,discoverSources} from "../apps/web/src/research-discovery";
import {planResearch,evidenceWorksheet} from "../apps/web/src/research-planning";
describe("research discovery",()=>{
 it("deduplicates and uses DOI links only",()=>{const x={title:["Fictional"],DOI:"10.1234/test",URL:"javascript:alert(1)"};const results=normalizeSources([x,x,{title:["Invalid"],DOI:"bad"}]);expect(results).toHaveLength(1);expect(results[0]?.url).toBe("https://doi.org/10.1234/test");});
 it("uses only supplied query",async()=>{const result=await discoverSources("fictional topic",async url=>{expect(String(url)).toContain("query.bibliographic=fictional+topic");return Response.json({message:{items:[],"total-results":0}});});expect(result.sources).toEqual([]);});
 it("rejects invalid query",async()=>{await expect(discoverSources(" ")).rejects.toThrow();});
 it("does not fabricate verified evidence",()=>{expect(planResearch("topic","").method).toBe("deterministic_template");expect(evidenceWorksheet("claim","","").status).toBe("requires_human_review");});
});
