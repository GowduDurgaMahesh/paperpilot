import { describe, expect, it } from "vitest";
import { createExtractionResult, MAX_EXTRACTED_CHARACTERS, MAX_LOCAL_FILE_BYTES } from "../apps/web/src/document-extraction-model.js";

describe("browser extraction result", () => {
  const file = { name: "example.pdf", size: 100 };
  it("normalizes line endings and counts words", () => {
    expect(createExtractionResult(file, "pdf", " Abstract\r\nTwo words ", 1)).toMatchObject({ text: "Abstract\nTwo words", wordCount: 3, characterCount: 18, extractionStatus: "completed" });
  });
  it("distinguishes empty PDF and DOCX", () => {
    expect(createExtractionResult(file, "pdf", "", 1).extractionStatus).toBe("no_extractable_text");
    expect(createExtractionResult(file, "docx", "", null).extractionStatus).toBe("empty_document");
  });
  it("rejects oversized files, pages and text", () => {
    expect(() => createExtractionResult({ ...file, size: MAX_LOCAL_FILE_BYTES + 1 }, "pdf", "", 1)).toThrow();
    expect(() => createExtractionResult(file, "pdf", "", 301)).toThrow();
    expect(() => createExtractionResult(file, "pdf", "a".repeat(MAX_EXTRACTED_CHARACTERS + 1), 1)).toThrow();
  });
});
