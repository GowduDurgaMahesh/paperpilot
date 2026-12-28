import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {validateDocxArchive,InvalidDocxError} from "../dist/docx-validation.js";
test("valid synthetic DOCX passes archive validation",async()=>{
 await validateDocxArchive(await readFile(new URL("./fixture.docx",import.meta.url)));
});
for(const name of ["missing-components","duplicate-path","unsafe-path","too-many-entries","compression-limit","entry-size-limit"]){
 test("reject "+name,async()=>{
 const bytes=await readFile(new URL("./"+name+".docx",import.meta.url));
 await assert.rejects(validateDocxArchive(bytes),InvalidDocxError);
 });
}
