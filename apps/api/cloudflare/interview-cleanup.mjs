import {createRevisionGuard} from "./interview-revision-guard.mjs";
// Wire to a scheduled trigger only after deployment approval.
export async function cleanupInterviewMetadata(env){await createRevisionGuard(env.DB).cleanup();}

import {createInterviewBudget} from "./interview-budget.mjs";
import {createInterviewRateLimit} from "./interview-rate-limit.mjs";
export async function cleanupAllInterviewMetadata(env){await cleanupInterviewMetadata(env);await createInterviewBudget(env.DB,{dailyLimit:1}).cleanup();await createInterviewRateLimit(env.DB).cleanup();}
