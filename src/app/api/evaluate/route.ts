import { NextRequest, NextResponse } from "next/server";
import { GeminiError, evaluateResume } from "@/lib/gemini";

export const runtime = "nodejs";
export const maxDuration = 60;

const MIN_INPUT_CHARS = 50;

export async function POST(req: NextRequest) {
  let body: {
    jobDescription?: unknown;
    resumeText?: unknown;
    technique?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const jobDescription =
    typeof body.jobDescription === "string" ? body.jobDescription.trim() : "";
  const resumeText =
    typeof body.resumeText === "string" ? body.resumeText.trim() : "";
  const technique =
    typeof body.technique === "string" ? body.technique : undefined;

  if (jobDescription.length < MIN_INPUT_CHARS) {
    return NextResponse.json(
      { error: "Job description is too short to evaluate." },
      { status: 400 }
    );
  }
  if (resumeText.length < MIN_INPUT_CHARS) {
    return NextResponse.json(
      { error: "Resume text is too short to evaluate." },
      { status: 400 }
    );
  }

  try {
    const result = await evaluateResume(jobDescription, resumeText, technique);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof GeminiError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Unexpected evaluation error:", err);
    return NextResponse.json(
      { error: "Evaluation failed unexpectedly. Try again." },
      { status: 500 }
    );
  }
}
