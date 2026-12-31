# Phase 20 — Wrapped title review

Under DOI comparison, compare the checked text with a shortlist. Full titles of three or more words and at least 12 normalized characters can span up to three consecutive lines. The local check tries both a word break and a joined word at common line-end hyphens before lowercase letters. Blank lines, DOI-bearing lines, common entry markers and sentence endings block joins.

Review original text shows the first candidate span in this tab. Inspect it before opting into bibliography export. Unmarked boundaries can cause false suggestions. Long titles, abbreviations and unusual wraps may be missed. The excerpt is excluded from both bibliography formats. No changes to storage or external services.

Run node --experimental-strip-types scripts/check-doi-audit.mjs and npm run check.