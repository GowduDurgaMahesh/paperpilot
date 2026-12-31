# Literature screening and novelty review

Run a keyword search and include the results explicitly. Repeat with up to five searches of ten Crossref records each. The review compares two to five user-defined concepts. Each accepts four alternatives separated by vertical bars. The research question describes the scope and is never automatically submitted.

Records use a case-insensitive DOI key or the supplied URL when the DOI is absent. The richest abstract is retained for duplicates. The first 20,000 characters of each abstract and the title are matched separately using contiguous normalized words. Ranking uses concept count, abstract coverage and publication year. A combined mention can span title and abstract. A separate count requires every concept within one abstract.

The reviewer opens the publication independently, checks the text and records a decision and evidence. Only substantive decisions with a nonempty note count as documented. Unavailable records remain unresolved. These checks cannot prove novelty, semantic equivalence or absence of prior work.

Included results, question, concepts and notes are component state only. Reloading, leaving the workspace or clearing the review removes them. A new search does not change a frozen review until the scope is edited and that search is included. No new external services, storage or inference.

Run node --experimental-strip-types scripts/check-novelty.mjs and npm run check.
