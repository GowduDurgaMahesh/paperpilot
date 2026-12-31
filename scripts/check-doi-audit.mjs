import assert from "node:assert/strict"
import {audit,auditReport} from "../apps/web/src/doiAudit.ts"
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
