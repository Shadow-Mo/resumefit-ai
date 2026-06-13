import mammoth from "mammoth";
import { extractText } from "unpdf";

/**
 * A digital (text-based) resume page yields thousands of characters;
 * anything below this across the whole document means the PDF has no
 * real text layer, i.e. it is a scanned/image-only PDF.
 */
const MIN_EXTRACTABLE_CHARS = 100;

export class ExtractionError extends Error {
  status: number;

  constructor(message: string, status = 422) {
    super(message);
    this.name = "ExtractionError";
    this.status = status;
  }
}

function normalizeText(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function extractPdfText(
  buffer: Buffer
): Promise<{ text: string; pageCount: number }> {
  let extracted: string;
  let pageCount: number;
  try {
    // unpdf uses a serverless-safe PDF.js build (no canvas, no DOM globals),
    // so this works on Vercel functions where pdf-parse crashed. A fresh
    // Uint8Array copy avoids handing PDF.js Node's shared Buffer pool.
    const result = await extractText(new Uint8Array(buffer), {
      mergePages: true,
    });
    extracted = result.text;
    pageCount = result.totalPages;
  } catch {
    throw new ExtractionError(
      "Could not read this PDF. The file may be corrupted or password-protected.",
      422
    );
  }

  const text = normalizeText(extracted);
  if (text.length < MIN_EXTRACTABLE_CHARS) {
    throw new ExtractionError(
      "This PDF appears to be scanned or image-based — no selectable text could be extracted. Please upload a text-based PDF or DOCX, or paste the resume text instead."
    );
  }
  return { text, pageCount };
}

export async function extractDocxText(buffer: Buffer): Promise<{ text: string }> {
  let raw: string;
  try {
    const result = await mammoth.extractRawText({ buffer });
    raw = result.value;
  } catch {
    throw new ExtractionError(
      "Could not read this DOCX file. The file may be corrupted or in an unsupported format.",
      422
    );
  }
  const text = normalizeText(raw);
  if (text.length < MIN_EXTRACTABLE_CHARS) {
    throw new ExtractionError(
      "This document contains too little text to evaluate. Please upload a complete resume."
    );
  }
  return { text };
}
