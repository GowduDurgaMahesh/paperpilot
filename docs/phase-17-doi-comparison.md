# Phase 17 — DOI comparison

Jump to DOI comparison. Paste references or use extracted manuscript text and compare against the current shortlist. Line numbers refer to the input. The 200,000-character and 500-identifier limits reject oversized scans. The comparison updates with shortlist changes and resets on input edits.

The check is local. Only Look up DOI contacts Crossref with the selected DOI. Check the returned metadata before adding. Downloads include DOI candidates, locations and shortlist titles, excluding manuscript passages. Keep the file private.

Repeated identifiers can reflect ordinary citations. Absence does not establish missing attribution. Check uncommon suffixes and wrapped lines manually. Run node --experimental-strip-types scripts/check-doi-audit.mjs and npm run check before deploying.