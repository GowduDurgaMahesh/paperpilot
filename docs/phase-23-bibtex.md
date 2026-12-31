# Phase 23 — BibTeX export

Download BibTeX from the reference shortlist or Download matched BibTeX after DOI comparison. The matched file follows the same selection and order as the text preview. A LaTeX style may sort entries differently.

Use RIS for reimport. The UTF-8 .bib file uses generic @misc entries because publication types are uncertain. Names are literal to preserve organizations and imported order. Check entry types, author parsing and URL escaping for your style. Citation keys derive from the DOI or fallback metadata. Editing that identity can change a key. Abstracts, comparison excerpts and private notes stay out of the file.

Run node --experimental-strip-types scripts/check-doi-audit.mjs and npm run check.
