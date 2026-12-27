import { Router } from "express";
import { z } from "zod";
import { auditDocumentStructure } from "./structure-audit.js";
import { analyzeResearchQuality } from "./research-quality.js";
import { analyzeResearchGaps } from "./research-gap-analysis.js";
import { analyzeCitationConsistency } from "./citation-consistency.js";
import { validateCitationStyle } from "./citation-style-validation.js";

const router = Router();

// The citation engines accept at most 200,000 characters. Validate against
// the smallest applicable limit so every check examines the same text.
const requestSchema = z.object({
  documentText: z.string().trim().min(1).max(200_000),
});

router.post("/", (req, res) => {
  const parsed = requestSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      error: {
        code: "INVALID_MANUSCRIPT_REVIEW_REQUEST",
        message:
          "Provide non-empty extracted manuscript text containing no more than 200,000 characters.",
      },
    });
    return;
  }

  const text = parsed.data.documentText;

  try {
    const structure = auditDocumentStructure(text);
    const quality = analyzeResearchQuality(text);
    const gaps = analyzeResearchGaps(text);
    const citationConsistency = analyzeCitationConsistency(text);
    const citationStyle = validateCitationStyle(text, "numbered");

    res.status(200).json({
      review: {
        reportType: "manuscript_heuristic_review",
        documentCharacters: text.length,
        structure,
        quality,
        gaps,
        citationConsistency,
        citationStyle,
        verification: "not_verified_against_literature",
        limitations: [
          "This bundle combines five deterministic text-only checks. It is not a peer review or scientific validation.",
          "The citation checks are designed primarily for numbered references and may not support other citation styles.",
          "Publication metadata, source truthfulness, originality, plagiarism, AI-generated writing, and novelty are not verified.",
          "No overall quality or readiness percentage is calculated.",
        ],
      },
      privacy: {
        persisted: false,
        storage: "memory_only",
        externalServicesUsed: false,
      },
    });
  } catch {
    res.status(500).json({
      error: {
        code: "MANUSCRIPT_REVIEW_FAILED",
        message: "The manuscript could not be reviewed. Please try again.",
      },
    });
  }
});

export default router;
