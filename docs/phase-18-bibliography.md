# Phase 18 — Matched bibliography

Run DOI comparison against a shortlist. Review missing identifiers and add any confirmed sources before exporting. Matches appear once, in order of first DOI occurrence. Select a subset, inspect the numbered preview and download generic RIS or plain text. The shortlist remains unchanged. Editing the input resets the comparison and selection.

The order reflects DOI placement, which may differ from in-text citation numbering. Check author names, completeness and reference style. Unmatched records and manuscript passages are excluded. This feature adds no storage or external calls.

Run node --experimental-strip-types scripts/check-doi-audit.mjs and npm run check.