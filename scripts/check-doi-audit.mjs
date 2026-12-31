import assert from "node:assert/strict"
import {exportList,citationRows,citeCommand} from "../apps/web/src/references.ts"
import {audit,auditReport,matchedReferences,titleSuggestions,bibliographyRows,choosePassages,doiPosition} from "../apps/web/src/doiAudit.ts"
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

const manual={...records[2],title:"A Study of Fictional Forests",publicationYear:2018}
const later={...manual,publicationYear:2020}
const exact={...records[0],title:"A Different Example Book"}
const library=[exact,later,manual]
const draft="Private author (2018). A study of fictional—forests.\n10.1234/A(1)\nA STUDY OF FICTIONAL FORESTS\nA Different Example Book"
const review=audit(draft,library)
const options=titleSuggestions(draft,library,review)
assert.equal(options.length,2)
assert.equal(options[0].yearNote,"Check year difference")
assert.equal(options[1].yearNote,"Year appears on line")
assert.equal(options[1].ambiguous,true)
assert.equal(options[1].occurrences,2)
assert.deepEqual(bibliographyRows(review,library,options,[],[]),[exact])
const selectedTitles=bibliographyRows(review,library,options,[options[1].key],[])
assert.deepEqual(selectedTitles,[manual,exact])
assert.deepEqual(bibliographyRows(review,library,options,[options[1].key],["10.1234/a(1)"]),[manual])
for(const format of ["txt","ris"])assert.doesNotMatch(exportList(selectedTitles,format),/Private author|2020/)
for(const line of ["A study of fictional forests 10.1234/other","A study of fictional forestsX","A study of fictional\n\nforests"]){
  assert.equal(titleSuggestions(line,library,audit(line,library)).length,0)
}
assert.equal(titleSuggestions("The book",[ {...manual,title:"The book"} ],audit("The book",[])).length,0)
console.log("Title review, ambiguity, explicit inclusion and mixed export tests passed")

function wrapped(value,source=manual){
  return titleSuggestions(value,[source],audit(value,[source]))
}
const snippet="Private 2018. A study of\nfictional for-\nests"
const [match]=wrapped("Earlier 2020\r\n"+snippet.replaceAll("\n","\r\n")+"\r\nAfter")
assert.deepEqual([match.line,match.endLine,match.context,match.occurrences],[2,4,snippet,1])
assert.equal(match.yearNote,"Year appears on line")
assert.equal(wrapped("Earlier 2020\nA study of fictional\nforests")[0].yearNote,"Year not compared")
assert.equal(wrapped("A study of fictional\nforests")[0].endLine,2)
assert.equal(wrapped("A study of fictional\nforests\nA study of fictional forests")[0].occurrences,2)
assert.equal(wrapped("A study of fictional-\nforests")[0].line,1)
for(const mid of ["\n\n",".\n","\n[2] ","\n2. ","\n• ","\n(3) ","\n10.1234/other "]){
  assert.equal(wrapped("A study of fictional"+mid+"forests").length,0)
}
assert.equal(wrapped("A study\nof\nfictional\nforests").length,0)
assert.equal(wrapped("A study of fictional\nforests 10.1234/conflict").length,0)
const outputRows=bibliographyRows(audit(snippet,[manual]),[manual],[match],[match.key],[])
for(const format of ["txt","ris"])assert.doesNotMatch(exportList(outputRows,format),/Private|for-\n/)
console.log("Wrapped titles, original lines, reference boundaries and privacy checks passed")

const repeatedText="Introduction (2020) A Study of Fictional Forests\n10.1234/a(1)\nTest (2018) A study of\nfictional for-\nests"
const shelf=[manual,exact]
const comparison=audit(repeatedText,shelf)
const choices=titleSuggestions(repeatedText,shelf,comparison)
const firstChoice=choices[0]
assert.equal(firstChoice.occurrences,2)
assert.equal(firstChoice.yearNote,"Check year difference")
const moved=choosePassages(choices,{[firstChoice.key]:1})
assert.equal(moved[0].yearNote,"Year appears on line")
assert.deepEqual([moved[0].line,moved[0].endLine],[3,5])
assert.equal(firstChoice.line,1)
assert.equal(firstChoice.passage(999).index,0)
assert.deepEqual(bibliographyRows(comparison,shelf,choices,[firstChoice.key],[]),[manual,exact])
assert.deepEqual(bibliographyRows(comparison,shelf,moved,[],[]),[exact])
const chosenRows=bibliographyRows(comparison,shelf,moved,[firstChoice.key],[])
assert.deepEqual(chosenRows,[exact,manual])
for(const format of ["txt","ris"]){
  const exported=exportList(chosenRows,format)
  assert.equal(exported.match(/A Study of Fictional Forests/g).length,1)
  assert.doesNotMatch(exported,/Introduction|fictional for-/)
}
assert.equal(wrapped(manual.title+" and "+manual.title)[0].occurrences,1)
console.log("Repeated title review, passage selection and export order passed")

const body22="Private introduction 10.1234/A(1), then 10.1234/b and 10.1234/a(1).\r\nLater 10.1234/B."
const scan22=audit(body22,records)
const [alpha,beta]=scan22.matched
const choose22={[alpha.id]:1}
assert.equal(doiPosition(alpha,choose22).offset,body22.indexOf("10.1234/a(1)"))
assert.equal(doiPosition(beta,{[beta.id]:1}).line,2)
for(const bad of [-1,1.5,99])assert.equal(doiPosition(alpha,{[alpha.id]:bad}).index,0)
const rows22=(choices={},omitted=[])=>bibliographyRows(scan22,records,[],[],omitted,choices)
assert.deepEqual(rows22(),records.slice(0,2))
assert.deepEqual(rows22(choose22),[records[1],records[0]])
assert.deepEqual(rows22({...choose22,[beta.id]:1}),records.slice(0,2))
assert.deepEqual(rows22(choose22,[alpha.id]),[records[1]])
for(const format of ["ris","txt"]){
  const out=exportList(rows22(choose22),format)
  assert.ok(out.indexOf("Other")<out.indexOf("Example"))
  assert.equal(out.match(/Example/g).length,1)
  assert.doesNotMatch(out,/Private introduction|Later/)
}
assert.deepEqual(alpha.locations,[1,1])
assert.doesNotMatch(auditReport(scan22),/Private introduction|Later/)
console.log("Repeated DOI positions, ordering, exclusions, reset and privacy passed")


const special={...records[0],title:"A & B_1: 50% #1 $5 {X} \\input{bad}\nMore ^~",authors:["Research and Development","Zhou, Li"],journal:"A & B"}
const bib=exportList([special,records[1],special],"bib")
assert.equal((bib.match(/@misc\{/g)||[]).length,2)
assert.ok(bib.includes("author = {{Research and Development} and {Zhou, Li}}"))
assert.ok(bib.includes("A \\& B\\_1: 50\\% \\#1 \\$5"))
assert.ok(bib.includes("doi = {10.1234/b}"))
assert.doesNotMatch(bib,/\\input|Private abstract|undefined|null/)
assert.equal(exportList([],"bib"),"")
const keys23=rows=>exportList(rows,"bib").match(/@misc\{[^,]+/g)
assert.deepEqual(keys23(rows22(choose22)),keys23(rows22()).reverse())
assert.equal(keys23(rows22(choose22,[alpha.id])).length,1)
assert.doesNotMatch(exportList(rows22(choose22),"bib"),/Private introduction|Later|Private abstract/)
console.log("BibTeX escaping, stable citation keys, exclusions and privacy passed")


const citations=citationRows([special,records[1],special])
const ids=citations.map(row=>row.key)
assert.deepEqual(ids,[...bib.matchAll(/@misc\{([^,]+),/g)].map(m=>m[1]))
assert.equal(citeCommand(citations,[]),"")
assert.equal(citeCommand([],ids),"")
assert.equal(citeCommand(citations,[ids[1],ids[1],"stale"]),"\\cite{"+ids[1]+"}")
assert.equal(citeCommand(citations,ids.slice().reverse()),"\\cite{"+ids.join(",")+"}")
const chosen24=rows22(choose22,[alpha.id])
assert.equal(citeCommand(citationRows(chosen24),ids),"\\cite{"+ids[1]+"}")
assert.equal(citeCommand(citationRows(rows22(choose22)),ids),"\\cite{"+ids[1]+","+ids[0]+"}")
assert.match(citeCommand(citationRows([records[2]]),citationRows([records[2]]).map(r=>r.key)),/^\\cite\{pp[0-9a-z-]+\}$/)
console.log("LaTeX citation commands match BibTeX keys, order and exclusions")
