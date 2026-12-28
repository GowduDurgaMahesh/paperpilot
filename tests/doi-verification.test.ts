import {describe,it,expect} from "vitest";
import {verifyDoi} from "../apps/web/src/doi-verification";
describe("DOI verification",()=>{
 it("matches requested DOI",async()=>{expect((await verifyDoi("10.1234/test",async()=>Response.json({message:{DOI:"10.1234/test",title:["Fictional"]}}))).status).toBe("metadata_matched");});
 it("rejects mismatched records",async()=>{await expect(verifyDoi("10.1234/test",async()=>Response.json({message:{DOI:"10.1234/other",title:["Fictional"]}}))).rejects.toThrow();});
 it("distinguishes missing records",async()=>{expect((await verifyDoi("10.1234/test",async()=>new Response("",{status:404}))).status).toBe("not_found_in_crossref");});
 it("rejects invalid identifiers before network access",async()=>{await expect(verifyDoi("invalid",async()=>{throw Error("unexpected request");})).rejects.toThrow("Invalid DOI");});
});
