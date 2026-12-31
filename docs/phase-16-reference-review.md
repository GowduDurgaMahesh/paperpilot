# Phase 16 — Review imported references

Open Reference shortlist → Manage shortlisted sources. Compare an imported record with Crossref by public DOI. Only the identifier is sent on request. Confirm the DOI identifies the intended publication before accepting any fields. Title, year, publication and authors are compared literally. Name order and date conventions may differ.

No field is selected by default. Missing Crossref values cannot erase current values. Author replacement uses the whole list and is unavailable for incomplete lists or over 250 authors. Updates remain local and do not turn imports into trusted search results. Restore original reference undoes all edits to that entry in this session. Re-export to keep edits. Existing reports stay unchanged.

Run node --experimental-strip-types scripts/check-comparison.mjs and npm run check. Test selective edits and restoration with fictional RIS metadata and a public DOI.