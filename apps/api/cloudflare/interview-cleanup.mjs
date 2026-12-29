import {createRevisionGuard} from "./interview-revision-guard.mjs";
// Wire to a scheduled trigger only after deployment approval.
export async function cleanupInterviewMetadata(env){await createRevisionGuard(env.DB).cleanup();}
