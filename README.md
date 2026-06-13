# ResumeFit AI

Score a resume against a job description with AI. Paste a JD on the left, paste or upload a resume (PDF/DOCX) on the right, and get per-category scores — skills, qualifications, certifications, experience, role fit — plus actionable insights.

## Stack

- **Next.js 16** (App Router) — frontend + backend API routes, no database
- **shadcn/ui + Tailwind CSS** — UI components
- **unpdf** / **mammoth** — server-side PDF and DOCX text extraction (unpdf ships a serverless-safe PDF.js build that runs on Vercel functions)
- **Google Gemini** (`@google/genai`) — evaluation via structured JSON output

## Getting started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Get a free Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey) and put it in `.env.local`:

   ```
   GEMINI_API_KEY=your-key-here
   ```

3. Run the dev server:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## How it works

- Uploading a file shows an instant client-side preview (PDF in an iframe; DOCX shows a file card since browsers can't render it inline). No server call happens until you click **Evaluate**.
- **`POST /api/extract`** — accepts a PDF or DOCX upload (max 5 MB), validates magic bytes, extracts text server-side. Scanned (image-only) PDFs are rejected with a 422 since they have no text layer; OCR is not supported. Called automatically by Evaluate when a file was uploaded.
- **`POST /api/evaluate`** — takes `{ jobDescription, resumeText, technique? }`, calls Gemini (`gemini-flash-lite-latest` by default, override with `GEMINI_MODEL`) with a recruiter-style system prompt and a strict response schema, and returns scores (0–100) for skills, qualifications, certifications, experience, and role fit, plus an overall score, verdict, insights, and red flags.
- Results open in a dialog; closing it (or the Reset button) clears everything for the next run.

## Experimenting with prompts

Prompt techniques live in [src/lib/prompts.ts](src/lib/prompts.ts) as a registry. Add a new `PromptTechnique` entry (few-shot, chain-of-thought, etc.), then select it per request with `{ "technique": "<id>" }` in the `/api/evaluate` body or globally via the `PROMPT_TECHNIQUE` env var. The response JSON shape is enforced by the schema in `gemini.ts`, so techniques only change the reasoning approach — making A/B comparisons fair.

Nothing is stored — documents are processed in memory per request.
