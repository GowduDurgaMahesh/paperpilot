// Deterministic excerpts, not semantic retrieval. Never persist selected text.
export function buildInterviewContext(state){
 const text=state.documentText;
 const limit=12000;
 const excerpts=text.length<=limit?[{offset:0,text}]:[0,Math.floor((text.length-4000)/2),text.length-4000].map(offset=>({offset,text:text.slice(offset,offset+4000)}));
 const result={coverage:text.length<=limit?"full_text":"partial_excerpts",manuscriptLength:text.length,excerpts,question:state.question,history:state.history.slice(-3),historyOmitted:Math.max(0,state.history.length-3)};
 let output=JSON.stringify(result);
 while(output.length>24000&&result.history.length>1){result.history.shift();result.historyOmitted++;output=JSON.stringify(result);}
 if(output.length>24000){result.excerpts=result.excerpts.map(e=>({...e,text:e.text.slice(0,1000)}));result.coverage="partial_excerpts";output=JSON.stringify(result);}
 if(output.length>24000)throw Error("INVALID_INTERVIEW_CONTEXT");
 return output;
}
