import {z} from "zod";
import {startInterviewSchema,interviewQuestionSchema,submitInterviewAnswerSchema} from "@paperpilot/shared";
const question=interviewQuestionSchema.strict();
const turn=z.object({question,answer:submitInterviewAnswerSchema.shape.answer}).strict();
export const interviewStateSchema=z.object({
 filename:startInterviewSchema.shape.filename,
 documentText:startInterviewSchema.shape.documentText.refine(s=>s.trim().length>0),
 history:z.array(turn).max(100),
 question:question.nullable()
}).strict().superRefine((s,ctx)=>{
 if(s.history.length===100&&s.question!==null)ctx.addIssue({code:"custom",path:["question"],message:"Interview limit reached"});
 if(JSON.stringify(s).length>3000000)ctx.addIssue({code:"custom",message:"Interview state exceeds limit"});
});
export function validateInterviewState(value:unknown){const result=interviewStateSchema.safeParse(value);if(!result.success)throw new Error("INVALID_INTERVIEW_STATE");return result.data;}
