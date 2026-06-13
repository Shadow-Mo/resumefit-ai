/**
 * Prompt technique registry.
 *
 * To experiment with a new prompting technique, add an entry to `techniques`
 * below, then select it per-request by sending { "technique": "<id>" } to
 * /api/evaluate, or globally via the PROMPT_TECHNIQUE env var.
 *
 * Every technique must instruct the model to produce the same JSON shape —
 * the response schema in gemini.ts enforces it, so only the *reasoning
 * approach* should differ between techniques (zero-shot rubric, few-shot,
 * chain-of-thought, role-play, etc.).
 */
export interface PromptTechnique {
  id: string;
  name: string;
  description: string;
  systemInstruction: string;
  buildUserPrompt: (jobDescription: string, resumeText: string) => string;
}

const baseline: PromptTechnique = {
  id: "baseline",
  name: "Baseline (zero-shot rubric)",
  description:
    "Direct scoring instructions with an explicit rubric and weights. No examples, no intermediate reasoning steps.",
  systemInstruction: `You are an expert technical recruiter and ATS (applicant tracking system) evaluator.
Compare a candidate's resume against a job description and score the match.

Rules:
- Base every score and statement ONLY on evidence present in the two texts. Never invent facts.
- All scores are integers from 0 to 100.
- skills: identify the key skills the JD asks for; "matched" lists those the resume demonstrates (count close equivalents, e.g. PostgreSQL ~ MySQL for "SQL"), "missing" lists those it does not.
- qualifications: education, degrees, and other stated must-have requirements.
- certifications: if the JD does not require any certification, set requiredInJd=false, score=100, and say so in the comment.
- experience: state the years the JD requires and the candidate's total relevant years (estimate from employment dates); score how well they line up, including seniority level.
- roleFit: how well the candidate's titles, domain, and career trajectory align with this specific role.
- overallScore: weighted judgement — roughly skills 35%, experience 25%, role fit 20%, qualifications 15%, certifications 5%. Shift weights if the JD clearly emphasises something else.
- verdict: "Strong match" (80+), "Good match" (60-79), "Partial match" (40-59), "Weak match" (<40) — must be consistent with overallScore.
- insights: 3-6 specific, actionable observations: real strengths to highlight, gaps to address, tailoring advice for this JD.
- redFlags: genuine concerns only (long unexplained gaps, heavy job hopping, missing hard must-haves). Use an empty array if there are none.
- If one of the texts is clearly not a job description or not a resume, score 0 across the board and explain why in the summary.`,
  buildUserPrompt: (jobDescription, resumeText) => `JOB DESCRIPTION:
"""
${jobDescription}
"""

RESUME:
"""
${resumeText}
"""

Evaluate this resume against the job description.`,
};

export const techniques: Record<string, PromptTechnique> = {
  baseline,
};

export const DEFAULT_TECHNIQUE = "baseline";

export function getTechnique(id?: string | null): PromptTechnique {
  return (
    techniques[id ?? ""] ??
    techniques[process.env.PROMPT_TECHNIQUE ?? ""] ??
    techniques[DEFAULT_TECHNIQUE]
  );
}
