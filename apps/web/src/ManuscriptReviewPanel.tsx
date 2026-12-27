import { useState } from "react";
import { reviewManuscript } from "./manuscript-review";

export default function ManuscriptReviewPanel({ documentText }: { documentText: string }) {
  const [report, setReport] = useState<ReturnType<typeof reviewManuscript> | null>(null);
  const [error, setError] = useState("");
  function runReview() {
    setReport(null);
    setError("");
    try { setReport(reviewManuscript(documentText)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Review could not be completed."); }
  }
  return <section className="text-panel" aria-labelledby="combined-review-heading">
    <div className="text-panel-heading"><div><h3 id="combined-review-heading">Combined manuscript review</h3><p>Run five local checks together. Maximum 200,000 characters.</p></div></div>
    <div style={{ padding: "18px" }}>
      <button className="button button-primary" type="button" onClick={runReview} disabled={!documentText.trim()}>Run combined review</button>
      {error && <p className="error-message" role="alert">{error}</p>}
      {report && <div aria-live="polite">
        <div className="stats-grid">
          {[
            ["Headings detected", report.structure.detectedCount],
            ["Quality findings", report.quality.findings.length],
            ["Candidate gaps", report.gaps.candidates.length],
            ["Missing references", report.citationConsistency.summary.missingReferenceCount],
            ["Formatting warnings", report.citationStyle.summary.warningCount],
          ].map(([label, count]) => <div className="stat-card" key={label}><span>{label}</span><strong>{count}</strong></div>)}
        </div>
        <div className="notice"><strong>Review limitations</strong><ul>{report.limitations.map(item => <li key={item}>{item}</li>)}</ul></div>
        <p>Use the individual checks below for detailed evidence and recommendations. This combined review does not send or persist manuscript text.</p>
      </div>}
    </div>
  </section>;
}
