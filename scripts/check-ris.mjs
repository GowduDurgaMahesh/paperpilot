import assert from "node:assert/strict"
import {parseRis,additions,maxBytes} from "../apps/web/src/ris.ts"
import {exportList} from "../apps/web/src/references.ts"
const item={title:"Fictional café",authors:["A. Test","B. Test"],publicationYear:2021,journal:"Demo",doi:"10.1234/demo",url:"",abstract:"Private",retrieved:"Today"}
const ris=exportList([item],"ris")
const [restored]=parseRis("\uFEFF"+ris).records
assert.equal(exportList([restored],"ris"),ris)
assert.equal(restored.imported,true)
assert.equal(restored.provider,undefined)
assert.equal(restored.abstract,null)
assert.equal(additions([item],[restored]).fresh.length,0)
assert.equal(additions([],[item,restored]).duplicates,1)
assert.equal(additions(Array(50).fill(item),[]).space,0)
const other=parseRis("TY  - JOUR\nT1  - Example\nA1  - Me\nY1  - 2020/01\nJF  - Demo\nUR  - javascript:bad\nAB  - Ignore\nER  -\nTY  - GEN\nTI  - Partial")
assert.equal(other.records[0].url,"")
assert.equal(other.records[0].publicationYear,2020)
assert.equal(other.warnings,1)
assert.equal(other.skipped,1)
assert.throws(()=>parseRis("TY  - GEN\nER  -"))
assert.throws(()=>parseRis("x".repeat(maxBytes+1)))
assert.throws(()=>parseRis(ris.repeat(251)))
assert.throws(()=>parseRis(exportList([item],"txt")))
console.log("RIS round trip, limits, provenance and merge checks passed")
