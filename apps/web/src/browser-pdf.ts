import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { createExtractionResult, MAX_LOCAL_FILE_BYTES, MAX_PDF_PAGES, MAX_EXTRACTED_CHARACTERS } from "./document-extraction-model";

GlobalWorkerOptions.workerSrc = workerUrl;

export async function extractBrowserPdf(file: File) {
  if (file.size === 0 || file.size > MAX_LOCAL_FILE_BYTES) throw new Error("Choose a nonempty PDF no larger than 20 MiB.");
  const data = new Uint8Array(await file.arrayBuffer());
  if (new TextDecoder().decode(data.subarray(0, 5)) !== "%PDF-") throw new Error("Invalid PDF signature.");
  const task = getDocument({ data, isEvalSupported: false });
  try {
    const pdf = await task.promise;
    if (pdf.numPages > MAX_PDF_PAGES) throw new Error("PDF exceeds 300 pages.");
    const pages: string[] = [];
    let count = 0;
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n);
      try {
        const content = await page.getTextContent();
        const text = content.items.map(item => "str" in item ? item.str + (item.hasEOL ? "\n" : " ") : "").join("").trim();
        count += text.length + (pages.length ? 2 : 0);
        if (count > MAX_EXTRACTED_CHARACTERS) throw new Error("Extracted text exceeds the processing limit.");
        pages.push(text);
      } finally { page.cleanup(); }
    }
    return createExtractionResult(file, "pdf", pages.join("\n\n"), pdf.numPages);
  } finally { await task.destroy(); }
}
