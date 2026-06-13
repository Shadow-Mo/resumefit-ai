import { NextRequest, NextResponse } from "next/server";
import { ExtractionError, extractDocxText, extractPdfText } from "@/lib/extract";
import type { ExtractResponse } from "@/lib/types";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

function detectFileType(file: File): "pdf" | "docx" | null {
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf") || file.type === "application/pdf") return "pdf";
  if (name.endsWith(".docx") || file.type === DOCX_MIME) return "docx";
  return null;
}

export async function POST(req: NextRequest) {
  let file: FormDataEntryValue | null;
  try {
    const formData = await req.formData();
    file = formData.get("file");
  } catch {
    return NextResponse.json({ error: "Invalid form data." }, { status: 400 });
  }

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided." }, { status: 400 });
  }

  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json(
      { error: "File is too large. Maximum size is 5 MB." },
      { status: 413 }
    );
  }

  const fileType = detectFileType(file);
  if (!fileType) {
    return NextResponse.json(
      { error: "Unsupported file type. Only PDF and DOCX files are accepted." },
      { status: 415 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  // Verify magic bytes so a renamed file can't sneak through:
  // PDF starts with "%PDF", DOCX is a ZIP container starting with "PK".
  const header = buffer.subarray(0, 4).toString("latin1");
  if (fileType === "pdf" && !header.startsWith("%PDF")) {
    return NextResponse.json(
      { error: "This file is not a valid PDF." },
      { status: 415 }
    );
  }
  if (fileType === "docx" && !header.startsWith("PK")) {
    return NextResponse.json(
      { error: "This file is not a valid DOCX document." },
      { status: 415 }
    );
  }

  try {
    if (fileType === "pdf") {
      const { text, pageCount } = await extractPdfText(buffer);
      const body: ExtractResponse = {
        text,
        fileName: file.name,
        fileType,
        pageCount,
      };
      return NextResponse.json(body);
    }
    const { text } = await extractDocxText(buffer);
    const body: ExtractResponse = { text, fileName: file.name, fileType };
    return NextResponse.json(body);
  } catch (err) {
    if (err instanceof ExtractionError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Unexpected extraction error:", err);
    return NextResponse.json(
      { error: "Failed to extract text from the file." },
      { status: 500 }
    );
  }
}
