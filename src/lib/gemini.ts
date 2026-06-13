import { GoogleGenAI, Type } from "@google/genai";
import { getTechnique } from "@/lib/prompts";
import type { EvaluationResult } from "@/lib/types";

const DEFAULT_MODEL = "gemini-flash-lite-latest";

/** Keep prompts well inside free-tier token limits. */
const MAX_INPUT_CHARS = 30_000;

const scoreProp = {
  type: Type.INTEGER,
  description: "Score from 0 to 100",
} as const;

const stringArray = { type: Type.ARRAY, items: { type: Type.STRING } } as const;

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    overallScore: scoreProp,
    verdict: {
      type: Type.STRING,
      enum: ["Strong match", "Good match", "Partial match", "Weak match"],
    },
    summary: {
      type: Type.STRING,
      description: "2-3 sentence executive summary of the candidate vs the role",
    },
    skills: {
      type: Type.OBJECT,
      properties: {
        score: scoreProp,
        matched: stringArray,
        missing: stringArray,
        comment: { type: Type.STRING },
      },
      required: ["score", "matched", "missing", "comment"],
    },
    qualifications: {
      type: Type.OBJECT,
      properties: {
        score: scoreProp,
        met: stringArray,
        unmet: stringArray,
        comment: { type: Type.STRING },
      },
      required: ["score", "met", "unmet", "comment"],
    },
    certifications: {
      type: Type.OBJECT,
      properties: {
        score: scoreProp,
        requiredInJd: { type: Type.BOOLEAN },
        matched: stringArray,
        missing: stringArray,
        comment: { type: Type.STRING },
      },
      required: ["score", "requiredInJd", "matched", "missing", "comment"],
    },
    experience: {
      type: Type.OBJECT,
      properties: {
        score: scoreProp,
        requiredYears: { type: Type.STRING },
        candidateYears: { type: Type.STRING },
        comment: { type: Type.STRING },
      },
      required: ["score", "requiredYears", "candidateYears", "comment"],
    },
    roleFit: {
      type: Type.OBJECT,
      properties: {
        score: scoreProp,
        comment: { type: Type.STRING },
      },
      required: ["score", "comment"],
    },
    insights: {
      ...stringArray,
      description: "3-6 specific, actionable observations",
    },
    redFlags: {
      ...stringArray,
      description: "Genuine concerns; empty array if none",
    },
  },
  required: [
    "overallScore",
    "verdict",
    "summary",
    "skills",
    "qualifications",
    "certifications",
    "experience",
    "roleFit",
    "insights",
    "redFlags",
  ],
} as const;

export class GeminiError extends Error {
  status: number;

  constructor(message: string, status = 502) {
    super(message);
    this.name = "GeminiError";
    this.status = status;
  }
}

function truncate(text: string): string {
  return text.length > MAX_INPUT_CHARS
    ? `${text.slice(0, MAX_INPUT_CHARS)}\n\n[...truncated]`
    : text;
}

export async function evaluateResume(
  jobDescription: string,
  resumeText: string,
  techniqueId?: string
): Promise<EvaluationResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new GeminiError(
      "GEMINI_API_KEY is not configured. Add it to .env.local (get a free key at https://aistudio.google.com/apikey).",
      500
    );
  }

  const ai = new GoogleGenAI({ apiKey });
  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;

  const technique = getTechnique(techniqueId);
  const prompt = technique.buildUserPrompt(
    truncate(jobDescription),
    truncate(resumeText)
  );

  let raw: string | undefined;
  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction: technique.systemInstruction,
        responseMimeType: "application/json",
        responseSchema,
        temperature: 0.2,
      },
    });
    raw = response.text;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (/429|RESOURCE_EXHAUSTED|quota/i.test(message)) {
      throw new GeminiError(
        "Gemini rate limit reached on the free tier. Wait a minute and try again.",
        429
      );
    }
    if (/API key|PERMISSION_DENIED|UNAUTHENTICATED/i.test(message)) {
      throw new GeminiError(
        "Gemini rejected the API key. Check GEMINI_API_KEY in .env.local.",
        500
      );
    }
    console.error("Gemini request failed:", err);
    throw new GeminiError("The evaluation service is unavailable. Try again shortly.");
  }

  if (!raw) {
    throw new GeminiError("Gemini returned an empty response. Try again.");
  }

  try {
    return JSON.parse(raw) as EvaluationResult;
  } catch {
    console.error("Unparseable Gemini response:", raw.slice(0, 500));
    throw new GeminiError("Could not parse the evaluation result. Try again.");
  }
}
