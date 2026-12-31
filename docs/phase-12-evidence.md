# Phase 12 — Citation and claim review

Use the academic sources panel after extraction or enter a public DOI manually. Check DOI reuses an exact Crossref result or requests the encoded DOI from Crossref. Only choose public identifiers. No API keys, AI calls, new storage or database changes.

Compare the cited title and year, then read the paper and supply a claim, excerpt and location. Number and negation flags are prompts for review. A human assesses support. Missing or unreachable records remain unconfirmed. The UTF-8 text report includes the current question and added entries only. Downloads can contain private text and remain on the device after sign-out.

Run `node --experimental-strip-types scripts/check-verification.mjs` and `npm run check`. Smoke test with a public DOI, fictional claim and conflicting numbers. Preview and remove the entry before leaving.
