import assert from "node:assert/strict"
import {normalize,candidates,parseWork,flags,report} from "../apps/web/src/verification.ts"
const id="10.1234/demo"
assert.equal(normalize("https://doi.org/10.1234/DEMO"),id)
for(const bad of ["private text",id+"?private",id+"#frag",id+" test","https://other.org/"+id])assert.equal(normalize(bad),"")
assert.deepEqual(candidates("("+id+"). "+id+";"),[id])
const data={message:{DOI:id,title:["Fixture"],published:{"date-parts":[[2025]]}}}
assert.throws(()=>parseWork(id+"x",data))
assert.throws(()=>parseWork(id,{}))
const row={id,title:"Fixture.",year:"2025",claim:"Improved 20%",evidence:"Improved 20%",locator:"p.3",verdict:"Supported",notes:"",record:parseWork(id,data)}
assert.deepEqual(flags(row),[])
const mismatch={...row,claim:"Did not improve 30%",year:"2026",title:"Other",verdict:"Unresolved"}
assert.equal(flags(mismatch).length,4)
assert.ok(flags({...row,evidence:""}).includes("Missing evidence"))
assert.ok(flags({...row,record:null}).includes("DOI record unconfirmed"))
const output=report([row,mismatch],"Fixture?")
for(const label of ["2 entries","1 unresolved","Year differs","Title differs","negation mismatch","30%","Fixture?","https://doi.org/"+id])assert.ok(output.includes(label))
assert.ok(report([row],"").includes("1 entry • "))
console.log("Citation and evidence checks passed")
