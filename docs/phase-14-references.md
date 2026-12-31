# Phase 14 — Reference shortlist

Select up to 50 public records across Crossref searches. Access them through the workspace menu, review their DOIs or export a numbered text list and generic RIS records. Check author order, completeness (30 authors maximum), publication types and citation style before submission. Exact normalized DOIs are deduplicated. Without a DOI the comparison uses metadata and a link.

The list stays in memory until reset, reload or sign out. Removing a reference leaves existing evidence entries alone. Exports contain bibliographic metadata only. No database or provider changes.

Run node --experimental-strip-types scripts/check-references.mjs and npm run check. In the browser, add a result, change the search, check the DOI from the shortlist and download both formats. Remove the test reference.
