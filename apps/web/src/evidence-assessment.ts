const tokens=(text:string):string[]=>text.toLowerCase().normalize("NFKC").match(/[\p{L}\p{N}]+/gu)||[];
export function screenEvidence(claim:string,evidence:string){
 if(!claim.trim()||claim.length>2000||evidence.length>10000)throw Error("Invalid evidence input.");
 const terms=[...new Set(tokens(claim).filter(t=>t.length>=4))];
 const available=new Set(tokens(evidence));
 const missing=terms.filter(t=>!available.has(t));
 const numbers=(text:string)=>text.match(/\b\d+(?:\.\d+)?%?/g)||[];
 const evidenceNumbers=new Set(numbers(evidence));
 return {status:evidence.trim()?"requires_human_review":"missing_evidence",matchedTerms:terms.filter(t=>available.has(t)),missingTerms:missing,unmatchedNumbers:[...new Set(numbers(claim))].filter(n=>!evidenceNumbers.has(n)),limitations:"Lexical screening only. Matching terms or numbers do not establish entailment, causality, or factual correctness."};
}
