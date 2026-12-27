import { createExtractionResult, MAX_LOCAL_FILE_BYTES } from "./document-extraction-model";

const LIMIT = 10 * 1024 * 1024;
export async function extractBrowserDocx(file: File) {
  if (!file.size || file.size > MAX_LOCAL_FILE_BYTES) throw new Error("Invalid DOCX size.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const view = new DataView(bytes.buffer);
  const u16 = (p: number) => view.getUint16(p, true);
  const u32 = (p: number) => view.getUint32(p, true);
  let end = bytes.length - 22;
  while (end >= Math.max(0, bytes.length - 65557) && !(u32(end) === 0x06054b50 && end + 22 + u16(end + 20) === bytes.length)) end--;
  if (end < Math.max(0, bytes.length - 65557)) throw new Error("Invalid DOCX archive.");
  const entries = u16(end + 10), start = u32(end + 16), length = u32(end + 12);
  if (u16(end + 4) || u16(end + 6) || u16(end + 8) !== entries || entries > 1000 || start + length !== end) throw new Error("Unsupported DOCX archive.");
  const names = new Set<string>();
  let pos = start, total = 0;
  let document: { offset: number; compressed: number; size: number; method: number } | undefined;
  for (let i = 0; i < entries; i++) {
    if (pos + 46 > end || u32(pos) !== 0x02014b50) throw new Error("Invalid ZIP directory.");
    const flags = u16(pos + 8), method = u16(pos + 10), compressed = u32(pos + 20), size = u32(pos + 24);
    const n = u16(pos + 28), extra = u16(pos + 30), comment = u16(pos + 32), offset = u32(pos + 42);
    const next = pos + 46 + n + extra + comment;
    if (next > end || flags & 1 || size > LIMIT || (size > 0 && (!compressed || size / compressed > 100))) throw new Error("Unsafe DOCX archive.");
    const name = new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(pos + 46, pos + 46 + n));
    if (!name || name.startsWith("/") || name.includes("\\") || name.includes("\0") || /^[a-z]:/i.test(name) || name.split("/").includes("..") || names.has(name.toLowerCase())) throw new Error("Unsafe DOCX path.");
    names.add(name.toLowerCase());
    total += size;
    if (total > 50 * 1024 * 1024) throw new Error("DOCX expansion limit exceeded.");
    if (name === "word/document.xml") document = { offset, compressed, size, method };
    pos = next;
  }
  if (pos !== end || !document || !names.has("[content_types].xml")) throw new Error("Required DOCX components missing.");
  const { offset, compressed, size, method } = document;
  if (offset + 30 > start || u32(offset) !== 0x04034b50 || u16(offset + 8) !== method || u16(offset + 6) & 1) throw new Error("Invalid DOCX local header.");
  const dataStart = offset + 30 + u16(offset + 26) + u16(offset + 28);
  if (dataStart + compressed > start || (method !== 0 && method !== 8)) throw new Error("Unsupported DOCX compression.");
  const data = bytes.slice(dataStart, dataStart + compressed);
  const stream = new Blob([data]).stream();
  const reader = (method === 8 ? stream.pipeThrough(new DecompressionStream("deflate-raw")) : stream).getReader();
  const chunks: Uint8Array[] = [];
  let actual = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      actual += value.length;
      if (actual > size || actual > LIMIT) throw new Error("DOCX expansion limit exceeded.");
      chunks.push(value);
    }
  } finally { await reader.cancel(); reader.releaseLock(); }
  if (actual !== size) throw new Error("Invalid DOCX entry size.");
  const xmlBytes = new Uint8Array(actual);
  let cursor = 0;
  for (const chunk of chunks) { xmlBytes.set(chunk, cursor); cursor += chunk.length; }
  const xml = new TextDecoder("utf-8", { fatal: true }).decode(xmlBytes);
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error("Unsupported DOCX XML declaration.");
  const dom = new DOMParser().parseFromString(xml, "application/xml");
  if (dom.getElementsByTagName("parsererror").length) throw new Error("Invalid DOCX XML.");
  const ns = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  if (dom.documentElement.localName !== "document" || dom.documentElement.namespaceURI !== ns) throw new Error("Invalid Word document.");
  const text = Array.from(dom.getElementsByTagNameNS(ns, "p"), p => Array.from(p.getElementsByTagNameNS(ns, "t"), t => t.textContent ?? "").join("")).join("\n");
  return createExtractionResult(file, "docx", text, null);
}
