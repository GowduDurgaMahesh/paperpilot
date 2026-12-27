
import { useState } from "react";

import { analyzeCitationConsistency } from "../../api/src/citation-consistency";

type Finding = {
  code:
    | "UNCITED_REFERENCE"
    | "MISSING_REFERENCE"
    | "DUPLICATE_REFERENCE"
    | "UNSUPPORTED_CITATION_STYLE"
    | "REFERENCES_SECTION_NOT_FOUND";
  severity: "warning" | "info";
  message: string;
  citationNumber?: number;
};

type AnalysisResult = {
  citationStyle: "numbered" | "unsupported" | "unknown";
  inTextCitationNumbers: number[];
  referenceNumbers: number[];
  matchedNumbers: number[];
  findings: Finding[];
  summary: {
    inTextCitationCount: number;
    uniqueInTextCitationCount: number;
    referenceEntryCount: number;
    matchedCount: number;
    missingReferenceCount: number;
    uncitedReferenceCount: number;
    duplicateReferenceCount: number;
  };
  limitations: string[];
};

type Privacy = { persisted: boolean; storage: string; externalServicesUsed: boolean };

type Props = {
  documentText: string;
};

function findingLabel(code: Finding["code"]): string {
  switch (code) {
    case "MISSING_REFERENCE":
      return "Missing reference";
    case "UNCITED_REFERENCE":
      return "Uncited reference";
    case "DUPLICATE_REFERENCE":
      return "Duplicate reference number";
    case "REFERENCES_SECTION_NOT_FOUND":
      return "References section not found";
    case "UNSUPPORTED_CITATION_STYLE":
      return "Style limitation";
  }
}

export default function CitationConsistencyPanel({
  documentText,
}: Props) {
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [privacy, setPrivacy] = useState<Privacy>();
  const [error, setError] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  async function analyze() {
    if (!documentText.trim() || isAnalyzing) return;

    setIsAnalyzing(true);
    setError("");
    setResult(null);
    setPrivacy(undefined);

    try {
      const text = documentText.trim();
      if (!text || text.length > 200_000) throw new Error("Provide non-empty manuscript text containing at most 200,000 characters.");
      setResult(analyzeCitationConsistency(text));
      setPrivacy({ persisted: false, storage: "memory_only", externalServicesUsed: false });
    } catch (cause) {
      setError(
        cause instanceof Error
            ? cause.message
            : "Citation consistency analysis could not be completed.",
      );
    } finally {
      setIsAnalyzing(false);
    }
  }

  return (
    <section className="text-panel" aria-labelledby="citation-consistency-title">
      <div className="text-panel-heading">
        <div>
          <h3 id="citation-consistency-title">Citation consistency</h3>
          <p>
            Check supported numbered citations against your detected reference
            list.
          </p>
        </div>
        <button
          className="button button-secondary button-small"
          type="button"
          onClick={analyze}
          disabled={!documentText.trim() || isAnalyzing}
        >
          {isAnalyzing ? "Checking…" : result ? "Run again" : "Check citations"}
        </button>
      </div>

      <div style={{ padding: "18px" }}>
        <p style={{ color: "var(--muted, #68736c)", marginTop: 0 }}>
          This check runs only when you select the button. It looks for bracketed
          numeric citations such as [1] and [2, 3].
        </p>

        {error && (
          <div className="error-message" role="alert">
            <strong>Analysis could not be completed</strong>
            <p>{error}</p>
          </div>
        )}

        {result && (
          <div aria-live="polite">
            <div className="stats-grid">
              <div className="stat-card">
                <span>Unique in-text numbers</span>
                <strong>
                  {result.summary.uniqueInTextCitationCount.toLocaleString()}
                </strong>
              </div>
              <div className="stat-card">
                <span>Reference entries</span>
                <strong>
                  {result.summary.referenceEntryCount.toLocaleString()}
                </strong>
              </div>
              <div className="stat-card">
                <span>Matched numbers</span>
                <strong>{result.summary.matchedCount.toLocaleString()}</strong>
              </div>
              <div className="stat-card">
                <span>Missing references</span>
                <strong>
                  {result.summary.missingReferenceCount.toLocaleString()}
                </strong>
              </div>
              <div className="stat-card">
                <span>Uncited references</span>
                <strong>
                  {result.summary.uncitedReferenceCount.toLocaleString()}
                </strong>
              </div>
              <div className="stat-card">
                <span>Duplicate numbers</span>
                <strong>
                  {result.summary.duplicateReferenceCount.toLocaleString()}
                </strong>
              </div>
            </div>

            <div style={{ marginTop: "18px" }}>
              <h4 style={{ marginBottom: "8px" }}>Findings</h4>

              {result.findings.length === 0 ? (
                <p>No findings were returned by this analysis.</p>
              ) : (
                <ul style={{ paddingLeft: "22px" }}>
                  {result.findings.map((finding, index) => (
                    <li
                      key={`${finding.code}-${finding.citationNumber ?? "none"}-${index}`}
                      style={{ marginBottom: "12px" }}
                    >
                      <strong>
                        {findingLabel(finding.code)}
                        {finding.citationNumber !== undefined
                          ? ` [${finding.citationNumber}]`
                          : ""}
                      </strong>
                      <p style={{ margin: "4px 0" }}>{finding.message}</p>
                      <span
                        style={{
                          color: "var(--muted, #68736c)",
                          fontSize: "0.85rem",
                        }}
                      >
                        {finding.severity === "warning"
                          ? "Review recommended"
                          : "Information"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="notice" style={{ marginTop: "18px" }}>
              <strong>What this check cannot verify</strong>
              <ul style={{ paddingLeft: "22px", marginBottom: 0 }}>
                {result.limitations.map((limitation, index) => (
                  <li key={`${index}-${limitation}`}>{limitation}</li>
                ))}
              </ul>
            </div>

            {privacy && (
              <p
                className="privacy-note"
                style={{ marginTop: "14px" }}
                role="status"
              >
                Privacy: {privacy.persisted ? "data persistence reported" : "not persisted"};{" "}
                {privacy.externalServicesUsed
                  ? "external services used"
                  : "no external services used"}.
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
