# Phase 7 research interviews

The signed-in workspace accepts an English excerpt typed by the user or copied explicitly from the beginning of a document. The excerpt and first two answers each select one of two editorial prompts using normalized gte-small embeddings. The model is a semantic ranker. The final answer and review stay local. No correctness score or generated claims are produced.

Only the current input, turn number and consent are submitted. The authenticated Edge Function checks consent on every turn, reserves one daily request and returns a choice index. The private table holds only counters, reset on the next UTC day with activity. Caps are 15 attempts per user and 150 shared. A failed model attempt can consume a slot. No paid provider or fallback is configured. Practice mode never calls the model.

Test with node --experimental-strip-types supabase/functions/paperpilot-interview/check.mjs. Verify live with fictional text. Check all three questions, clearing, retry, local practice and page reload. To disable hosted interviews set VITE_INTERVIEW_ENABLED to false and rebuild. The original projects function stays independent.
