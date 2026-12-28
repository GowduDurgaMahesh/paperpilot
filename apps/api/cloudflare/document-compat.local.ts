// Local compatibility experiment only. No upload endpoint or production deployment.
import {getDocument} from "pdfjs-dist/legacy/build/pdf.mjs";
import mammoth from "mammoth";
import {validateDocxArchive} from "../src/docx-validation.ts";
export default {fetch(){return Response.json({pdf:typeof getDocument==="function",docx:typeof mammoth.extractRawText==="function",archiveValidation:typeof validateDocxArchive==="function"});}};
