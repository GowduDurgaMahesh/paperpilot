import assert from "node:assert/strict"
import {unique,exportList,publicLink} from "../apps/web/src/references.ts"

const a={title:"Fictional study",authors:["M. Example","B. Test"],publicationYear:2024,journal:"Studies",doi:"10.1234/Test",url:"https://example.org",abstract:"EXCLUDED",retrieved:"yesterday"}
const b={...a,doi:"https://doi.org/10.1234/test",title:"Alias"}
const c={...a,doi:null,authors:[],publicationYear:null,journal:null,url:"javascript:example",title:"Another study\nER  - \r\nTY  - GEN"}
assert.deepEqual(unique([a,b,c,c]),[a,c])
assert.deepEqual(unique([a,{...a,doi:null,url:b.doi}]),[a])
assert.equal(publicLink(c),"")
assert.equal(publicLink({...c,url:"https://user:pass@example.org"}),"")
assert.equal(exportList([],"txt"),"")
const ris=exportList([a,b,c],"ris")
assert.equal(ris.match(/^TY  - /gm)?.length,2)
assert.equal(ris.match(/^ER  - /gm)?.length,2)
assert.equal(ris.match(/^AU  - /gm)?.length,2)
assert.match(ris,/DO  - 10\.1234\/test\r\n/)
const txt=exportList([c,a],"txt")
assert.match(txt,/Author unavailable \(n\.d\.\)/)
assert.match(txt,/\[2\] M\. Example, B\. Test/)
assert.doesNotMatch(txt+ris,/EXCLUDED|javascript:|undefined|Alias/)
console.log("Reference export and deduplication checks passed")
