const words=(text:string):string[]=>text.toLowerCase().normalize("NFKC").match(/[\p{L}\p{N}]+/gu)||[];
function shingles(text:string){const tokens=words(text);const set=new Set<string>();for(let i=0;i+4<tokens.length;i++)set.add(tokens.slice(i,i+5).join(" "));return set;}
export function compareSource(manuscript:string,source:string){
 if(manuscript.length>200000||source.length>200000)throw Error("Text limit exceeded.");
 const a=shingles(manuscript),b=shingles(source);
 if(!a.size||!b.size)return {status:"insufficient_text" as const,matched:0,manuscriptPhrases:a.size,overlap:null};
 let matched=0;for(const phrase of a)if(b.has(phrase))matched++;
 return {status:"compared" as const,matched,manuscriptPhrases:a.size,overlap:matched/a.size,limitations:"Exact five-word phrase overlap against this supplied source only. Not plagiarism detection, semantic similarity, or proof of originality."};
}
export function compareLiterature(question:string,sources:{title:string;abstract:string|null;doi:string|null}[]){
 if(!question.trim()||question.length>1000||sources.length>10)throw Error("Invalid comparison.");
 const terms=new Set(words(question).filter(w=>w.length>=4));
 return sources.map(s=>{const available=words(s.title+" "+(s.abstract||""));const found=[...terms].filter(t=>available.includes(t));return {title:s.title,doi:s.doi,matchedTerms:found,unmatchedTerms:[...terms].filter(t=>!found.includes(t)),coverage:s.abstract?"title_and_abstract":"title_only",status:"requires_literature_review" as const};});
}
