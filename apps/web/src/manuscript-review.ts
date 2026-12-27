import { auditDocumentStructure } from "../../api/src/structure-audit";
import { analyzeResearchQuality } from "../../api/src/research-quality";
import { analyzeResearchGaps } from "../../api/src/research-gap-analysis";
import { analyzeCitationConsistency } from "../../api/src/citation-consistency";
import { validateCitationStyle } from "../../api/src/citation-style-validation";

export function reviewManuscript(documentText: string) {
  const text = documentText.trim();
  if (!text || text.length > 200_000) throw new Error("Provide non-empty manuscript text containing at most 200,000 characters.");
  return {
    reportType: "manuscript_heuristic_review" as const,
    documentCharacters: text.length,
    structure: auditDocumentStructure(text),
    quality: analyzeResearchQuality(text),
    gaps: analyzeResearchGaps(text),
    citationConsistency: analyzeCitationConsistency(text),
    citationStyle: validateCitationStyle(text, "numbered"),
    verification: "not_verified_against_literature" as const,
    limitations: [
      "These five text-only checks are not peer review or scientific validation.",
      "Citation checks primarily support numbered references.",
      "Source truthfulness, originality, plagiarism, AI-generated writing and novelty are not verified.",
      "No overall quality or readiness percentage is calculated.",
    ],
  };
}
