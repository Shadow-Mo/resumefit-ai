"use client";

import { useState } from "react";
import {
  Briefcase,
  LoaderCircle,
  ScanSearch,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import { ResumePanel } from "@/components/resume-panel";
import { ResultsDialog } from "@/components/results-dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import type {
  EvaluationResult,
  ExtractResponse,
  ResumeInput,
} from "@/lib/types";

const MIN_INPUT_CHARS = 50; // keep in sync with /api/evaluate

export default function Home() {
  const [jd, setJd] = useState("");
  const [resume, setResume] = useState<ResumeInput | null>(null);
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<EvaluationResult | null>(null);
  // Bumping the key remounts ResumePanel, clearing its internal state on reset.
  const [panelKey, setPanelKey] = useState(0);

  const canEvaluate =
    jd.trim().length >= MIN_INPUT_CHARS &&
    resume !== null &&
    (resume.kind === "file" || resume.text.trim().length >= MIN_INPUT_CHARS);

  async function handleEvaluate() {
    if (!resume) return;
    setEvaluating(true);
    setError(null);
    try {
      let resumeText: string;
      if (resume.kind === "file") {
        const formData = new FormData();
        formData.append("file", resume.file);
        const res = await fetch("/api/extract", {
          method: "POST",
          body: formData,
        });
        const json = (await res.json()) as ExtractResponse & {
          error?: string;
        };
        if (!res.ok) {
          setError(json.error ?? "Failed to read the uploaded file.");
          return;
        }
        resumeText = json.text;
      } else {
        resumeText = resume.text;
      }

      const res = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobDescription: jd, resumeText }),
      });
      const json = (await res.json()) as EvaluationResult & { error?: string };
      if (!res.ok) {
        setError(json.error ?? "Evaluation failed. Try again.");
        return;
      }
      setResult(json);
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setEvaluating(false);
    }
  }

  function handleReset() {
    setResult(null);
    setError(null);
    setJd("");
    setResume(null);
    setPanelKey((k) => k + 1);
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-muted/30">
      <header className="shrink-0 border-b bg-background">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-3">
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ScanSearch className="size-5" />
          </div>
          <div>
            <h1 className="text-lg leading-tight font-semibold">
              ResumeFit AI
            </h1>
            <p className="text-xs text-muted-foreground">
              Score a resume against a job description with AI
            </p>
          </div>
          <div className="ml-auto flex items-center gap-3">
            {!canEvaluate && !evaluating && (
              <p className="hidden text-xs text-muted-foreground md:block">
                Add a job description (≥{MIN_INPUT_CHARS} chars) and a resume
              </p>
            )}
            <Button
              disabled={!canEvaluate || evaluating}
              onClick={handleEvaluate}
            >
              {evaluating ? (
                <>
                  <LoaderCircle className="animate-spin" />
                  Evaluating…
                </>
              ) : (
                <>
                  <Sparkles />
                  Evaluate Resume
                </>
              )}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-4 px-4 py-4">
        {error && (
          <Alert variant="destructive" className="shrink-0">
            <TriangleAlert />
            <AlertTitle>Evaluation failed</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="grid min-h-0 flex-1 grid-rows-2 gap-4 lg:grid-cols-2 lg:grid-rows-1">
          <Card className="flex min-h-0 flex-col">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Briefcase className="size-4 text-muted-foreground" />
                Job Description
              </CardTitle>
              <CardDescription>
                Paste the job description you want to match against.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex min-h-0 flex-1 flex-col">
              <Textarea
                value={jd}
                onChange={(e) => setJd(e.target.value)}
                placeholder="Paste the full job description here — role, responsibilities, required skills, qualifications…"
                className="min-h-0 flex-1 resize-none field-sizing-fixed"
              />
              <p className="mt-1.5 shrink-0 text-xs text-muted-foreground">
                {jd.trim().length.toLocaleString()} characters
              </p>
            </CardContent>
          </Card>

          <ResumePanel key={panelKey} onResumeChange={setResume} />
        </div>
      </main>

      <ResultsDialog result={result} onReset={handleReset} />
    </div>
  );
}
