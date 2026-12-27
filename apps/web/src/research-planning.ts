export function planResearch(topic:string,question:string){
 topic=topic.trim();question=question.trim();
 if(!topic||topic.length>300||question.length>1000)throw Error("Invalid research brief.");
 return {topic,question,method:"deterministic_template" as const,clarifications:["What population or system is being studied?","What outcome will be measured?","What baseline or comparison is appropriate?","What evidence and data are available?","What ethical or practical constraints apply?"],outline:["Introduction and research problem","Related work and evidence","Research question and objectives","Methodology and evaluation","Results (only measured findings)","Discussion and limitations","Conclusion and references"],limitations:["This is a planning template, not AI-generated research or verified novelty."]};
}
export function evidenceWorksheet(claim:string,doi:string,evidence:string){
 if(!claim.trim()||claim.length>2000||evidence.length>10000||doi.length>500)throw Error("Invalid evidence entry.");
 return {claim:claim.trim(),doi:doi.trim(),evidence:evidence.trim(),status:"requires_human_review" as const};
}
