import {createInterviewWorkflow} from "./interview-workflow.mjs";
import {validateInterviewState} from "./interview-state-schema.ts";
export function createValidatedInterviewWorkflow(options:Omit<Parameters<typeof createInterviewWorkflow>[0],"validateState">){
 return createInterviewWorkflow({...options,validateState:validateInterviewState});
}
