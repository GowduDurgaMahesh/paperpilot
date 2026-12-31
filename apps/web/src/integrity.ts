export const maxChars=50000;

export const rules={
 placeholder:["Unfinished reference","Replace the placeholder with a verified source or remove the unsupported claim."],
 statistic:["Percentage without a nearby source marker","Check the original data and denominator. Cite the source or point to your methods, table or figure."],
 certainty:["Absolute claim","Check the scope of the evidence. Name the population, uncertainty and relevant exceptions."],
 assistant:["Possible assistant response","Check whether this is a quotation or leftover tool output. Attribute quoted material and disclose applicable tool use."],
 duplicate:["Repeated sentence","Compare with the earlier sentence. Keep it if the repetition serves a purpose."],
 opening:["Recurring sentence opening","Check whether these sentences make distinct points. Keep consistent terminology when it helps the reader."]
} as const;
type Rule=keyof typeof rules;
export type Finding={rule:Rule;sentence:number;start:number;end:number;previous:number|null};
const citation=/\[\s*\d+(?:[\d\s,–-]*)\]|\([^()]{0,120}\b(?:19|20)\d{2}[a-z]?[^()]{0,60}\)|\b(?:fig(?:ure)?\.?|table|appendix|section)\s+(?:\d+|[A-Z]\b)|doi\.org\/|https?:\/\//i;
const patterns:Partial<Record<Rule,RegExp>>={
 placeholder:/\[(?:citation needed|ref(?:erence)?\s*(?:needed|\?+)?|source needed|insert (?:citation|source|reference))\]|\b(?:TODO|TBD)\b/i,
 certainty:/\b(?:always|never|guarantees?|proves? conclusively|without exception|beyond (?:any|all) doubt|in every case)\b/i,
 assistant:/\b(?:as an? AI(?: language model| assistant)\b|here(?:'s| is) (?:a |the )?(?:revised|rewritten|updated) (?:version|paragraph|draft)|I (?:cannot|can't) (?:browse the (?:web|internet)|access external (?:links|websites)))\b/i,
 statistic:/\b\d+(?:[.,]\d+)?\s*(?:%|percent(?:age points)?\b)/i
};

export function inspectDraft(text:string){
 if(text.length>maxChars)throw Error("Choose up to 50,000 characters.");
 const heading=/^[ \t]*(?:references|bibliography|works cited)[ \t]*:?[ \t]*\r?$/im.exec(text);
 const body=text.slice(0,heading?.index);
 if(!/[\p{L}\p{N}]/u.test(body))throw Error("Enter some English prose before the references heading.");
 const findings:Finding[]=[];
 const seen=new Map<string,number>();
 const starts=new Map<string,{first:number;count:number}>();
 let number=0,words=0;
 const sentences=new Intl.Segmenter("en",{granularity:"sentence"});
 for(const {index,segment} of sentences.segment(body)){
   const parts=Array.from(segment.matchAll(/[\p{L}\p{N}]+/gu));
   if(!parts.length)continue;
   number++;
   words+=parts.length;
   function add(rule:Rule,offset:number,length:number,previous:number|null=null){
     findings.push({rule,sentence:number,start:index+offset,end:index+offset+length,previous});
   }
   for(const rule of Object.keys(patterns) as Rule[]){
     const match=patterns[rule]!.exec(segment);
     if(match&&(rule!=="statistic"||!citation.test(segment)))add(rule,match.index,match[0].length);
   }
   if(parts.length<8)continue;
   const tokens=parts.map(m=>m[0].toLowerCase());
   const key=tokens.join(" ");
   const earlier=seen.get(key);
   if(earlier){
     add("duplicate",0,segment.trimEnd().length,earlier);
     continue;
   }
   seen.set(key,number);
   const prefix=tokens.slice(0,3).join(" ");
   const group=starts.get(prefix)??{first:number,count:0};
   group.count++;
   starts.set(prefix,group);
   if(group.count>=3)add("opening",parts[0]!.index!,parts[2]!.index!+parts[2]![0].length-parts[0]!.index!,group.first);
 }
 return {findings,words,sentences:number,excluded:!!heading};
}
