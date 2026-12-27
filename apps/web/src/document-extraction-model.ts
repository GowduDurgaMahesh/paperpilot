export const MAX_LOCAL_FILE_BYTES = 20 * 1024 * 1024;
export const MAX_PDF_PAGES = 300;
export const MAX_EXTRACTED_CHARACTERS = 2_000_000;

export function createExtractionResult(file: Pick<File, "name" | "size">, format: "pdf" | "docx", rawText: string, pageCount: number | null) {
  if (file.size === 0 || file.size > MAX_LOCAL_FILE_BYTES) {
    throw new Error("Choose a nonempty document no larger than 20 MiB.");
  }
  if (pageCount !== null && (!Number.isInteger(pageCount) || pageCount < 1 || pageCount > MAX_PDF_PAGES)) {
    throw new Error("PDF page count exceeds the supported range.");
  }
  if (rawText.length > MAX_EXTRACTED_CHARACTERS) {
    throw new Error("The extracted document text exceeds the processing limit.");
  }
  const text = rawText.replace(/\r\n?/gu, "\n").trim();
  return {
    filename: file.name, format, sizeBytes: file.size, pageCount,
    characterCount: text.length,
    wordCount: text ? text.split(/\s+/u).length : 0,
    extractionStatus: text ? "completed" as const : format === "pdf" ? "no_extractable_text" as const : "empty_document" as const,
    text,
  };
}
