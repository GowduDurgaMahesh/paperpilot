import assert from "node:assert/strict"
import {exportList} from "../apps/web/src/references.ts"
import {audit,auditReport,matchedReferences} from "../apps/web/src/doiAudit.ts"
const a={title:"Example",doi:"10.1234/A(1)",url:""}
const b={title:"Other",doi:null,url:"https://doi.org/10.1234/b"}
const c={title:"Manual",doi:null,url:""}
const text="Private sentence (https://doi.org/10.1234/a(1)).\r\n10.1234/A(1), 10.1234/c.\n10.1234/bad?query"
const result=audit(text,[a,b,c])
assert.deepEqual(result.matched[0].locations,[1,2])
assert.equal(result.repeated.length,1)
assert.equal(result.missing[0].id,"10.1234/c")
assert.equal(result.unsupported[0].title,"Manual")
assert.equal(result.absent[0].id,"10.1234/b")
assert.equal(result.skipped,1)
assert.equal(audit(text,[a,{...b,doi:"10.1234/c"}]).missing.length,0)
assert.equal(audit("No IDs",[a]).matched.length,0)
assert.throws(()=>audit("x".repeat(200001),[]))
assert.throws(()=>audit(Array.from({length:501},(_,i)=>"10.1234/"+i).join(" "),[]))
assert.doesNotMatch(auditReport(result),/Private sentence|bad\?query/)
assert.match(auditReport(result),/Lines 1, 2/)
console.log("DOI comparison, report privacy, punctuation and bounds passed")

const records=[a,b,c].map(item=>({...item,authors:["Test Author"],publicationYear:2025,abstract:"Private abstract"}))
const check=audit("Private body 10.1234/b 10.1234/notfound 10.1234/a(1) 10.1234/b",records)
const selected=matchedReferences(check,records)
assert.deepEqual(selected,[records[1],records[0]])
assert.deepEqual(matchedReferences(audit("",records),records),[])
assert.equal(records[0].title,"Example")
for(const format of ["ris","txt"]){
  const output=exportList(selected,format)
  assert.ok(output.indexOf("Other")>=0&&output.indexOf("Other")<output.indexOf("Example"))
  assert.equal(output.match(/Other/g).length,1)
  assert.doesNotMatch(output,/Private|Manual|notfound/)
}
console.log("Matched bibliography order, exclusions and export checks passed")
