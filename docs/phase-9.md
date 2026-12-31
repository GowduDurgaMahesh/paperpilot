# Phase 9 source overlap

Academic discovery works with or without an uploaded document. Only explicitly submitted keywords go to Crossref via the existing API. Comparison uses local text in the tab. The report compares up to 50,000 characters per input against up to ten returned abstracts and one user-supplied reference.

The matcher indexes eight-word windows, ignoring case and punctuation, and extends matches in source order. Repeated source windows can have multiple locations. The first occurrence anchors each new match. Coverage is the union of matched draft word positions. The report shows the five longest examples per source, with word positions and excerpts. No originality score, AI detection or paraphrase detection is inferred.

Run node --experimental-strip-types scripts/check-overlap.mjs and npm run check. Test with fictional text only. Confirm editing the passage, clearing and changing search results invalidate previous findings.
