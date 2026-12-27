import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createServer, type Server } from "node:http";
import app from "../apps/api/src/app.js";
import { reviewManuscript } from "../apps/web/src/manuscript-review";

let server: Server;
let baseUrl: string;

beforeAll(async () => {
  server = createServer(app);
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });
  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("Could not determine API test port");
  }
  baseUrl = `http://127.0.0.1:${address.port}`;
});

afterAll(async () => {
  if (server?.listening) {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

function review(body: unknown) {
  return fetch(`${baseUrl}/api/manuscripts/review`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("Unified manuscript review API", () => {
  it("returns the five existing deterministic engines as one consistent result", async () => {
    const text = [
      "Abstract",
      "This paper reviews an illustrative method.",
      "Introduction",
      "This study outlines a problem.",
      "Methodology",
      "We describe the dataset.",
      "Results",
      "We report an example result [1].",
      "Discussion",
      "Future research should test the method on external data.",
      "Conclusion",
      "More evidence is necessary.",
      "References",
      "[1] Example Author. Example Title. 2025.",
    ].join("\n");
    const response = await review({ documentText: text });
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.review.reportType).toBe("manuscript_heuristic_review");
    expect(body.review.documentCharacters).toBe(text.length);
    expect(body.review.structure.auditType).toBe("document_structure");
    expect(body.review.quality.reportType).toBe("research_quality_review");
    expect(body.review.gaps.reportType).toBe("research_gap_analysis");
    expect(body.review.citationConsistency.summary).toBeDefined();
    expect(body.review.citationStyle.selectedStyle).toBe("numbered");
    expect(body.review.verification).toBe("not_verified_against_literature");
    expect(body.privacy).toEqual({
      persisted: false,
      storage: "memory_only",
      externalServicesUsed: false,
    });
    const serialized = JSON.stringify(body.review);
    expect(serialized).not.toContain('"noveltyScore"');
    expect(serialized).not.toContain('"plagiarismScore"');
    expect(serialized).not.toContain('"readinessScore"');
  });

  it("rejects missing, blank, incorrect and oversized manuscript text", async () => {
    for (const body of [
      {},
      { documentText: "" },
      { documentText: "  \n  " },
      { documentText: 123 },
      { documentText: "a".repeat(200_001) },
    ]) {
      const response = await review(body);
      const data = await response.json();
      expect(response.status).toBe(400);
      expect(data.error.code).toBe("INVALID_MANUSCRIPT_REVIEW_REQUEST");
    }
  });

  it("returns an explicit unsupported-method notice rather than a false source check", async () => {
    const response = await review({ documentText: "A short manuscript with no references." });
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(data.review.gaps.verification).toBe("not_verified_against_literature");
    expect(data.review.limitations.join(" ")).toMatch(/not verified/);
  });
});

describe("JSON transport boundaries", () => {
  it("rejects malformed JSON without leaking parser details", async () => {
    const response = await fetch(baseUrl + "/api/manuscripts/review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: '{"documentText":',
    });
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("INVALID_JSON");
  });

  it("rejects compressed requests before parsing", async () => {
    const response = await fetch(baseUrl + "/api/manuscripts/review", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Content-Encoding": "gzip" },
      body: "not compressed",
    });
    expect(response.status).toBe(415);
    expect((await response.json()).error.code).toBe("UNSUPPORTED_ENCODING");
  });

  it("rejects requests exceeding the transport size limit", async () => {
    const response = await review({ documentText: "a".repeat(3 * 1024 * 1024 + 1) });
    expect(response.status).toBe(413);
    expect((await response.json()).error.code).toBe("REQUEST_TOO_LARGE");
  });
});

describe("Browser manuscript review parity", () => {
  it("matches all five API engine outputs for fictional manuscript text", async () => {
    const text = "Abstract\nExample study.\nMethodology\nA fictional dataset.\nResults\nExample [1] and [3].\nDiscussion\nFuture research should test external data.\nReferences\n[1] Example Author. Example Title. 2025.\n[2] Another Author. Another Title. 2024.";
    const local = reviewManuscript("  " + text + "  ");
    const response = await review({ documentText: text });
    expect(response.status).toBe(200);
    const { review: remote } = await response.json();
    for (const key of ["structure", "quality", "gaps", "citationConsistency", "citationStyle", "documentCharacters", "verification", "reportType"] as const) {
      expect(local[key]).toEqual(remote[key]);
    }
    expect(local.verification).toBe("not_verified_against_literature");
    expect(JSON.stringify(local)).not.toMatch(/"(noveltyScore|plagiarismScore|readinessScore)"/);
  });
  it("rejects empty and oversized local input", () => {
    for (const text of ["", " \n ", "a".repeat(200_001)]) {
      expect(() => reviewManuscript(text)).toThrow(/200,000/);
    }
  });
  it("accepts the exact character boundary without truncation", () => {
    expect(reviewManuscript("a".repeat(200_000)).documentCharacters).toBe(200_000);
  });
});
