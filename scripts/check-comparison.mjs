import assert from "node:assert/strict"
import {readMatch,applyFields,differences,fields} from "../apps/web/src/compareReference.ts"
import {exportList} from "../apps/web/src/references.ts"
import {parseRis} from "../apps/web/src/ris.ts"

const id="10.1234/demo"
const [item]=parseRis("TY  - GEN\nTI  - Original\nDO  - "+id+"\nAU  - Original Name\nPY  - 2021\nT2  - Journal\nER  -").records
const message={DOI:id,title:["Updated"],published:{"date-parts":[[2022]]},"container-title":["Publication"],author:[{family:"Example",given:"A"},{name:"Group B"}]}
const match=readMatch(id,{message})
assert.deepEqual(differences(item,match),fields)
assert.throws(()=>readMatch(id+"x",{message}))
assert.throws(()=>applyFields({...item,doi:null},match,fields))
assert.deepEqual(applyFields(item,match,[]),item)
const updated=applyFields(item,match,["title","authors"])
assert.deepEqual(updated.authors,["Example, A","Group B"])
assert.equal(updated.publicationYear,2021)
assert.equal(updated.journal,"Journal")
assert.equal(updated.imported,true)
assert.equal(updated.provider,undefined)
assert.deepEqual(differences(updated,match),["publicationYear","journal"])
assert.equal(item.title,"Original")
assert.equal(parseRis(exportList([updated],"ris")).records[0].title,"Updated")
assert.match(exportList([updated],"txt"),/Updated/)
const partial=readMatch(id,{message:{DOI:id,title:["Original"],author:[{}],published:{"date-parts":[[0]]}}})
assert.deepEqual(applyFields(item,partial,fields),item)
console.log("Reference comparison, missing fields, selective updates and exports passed")