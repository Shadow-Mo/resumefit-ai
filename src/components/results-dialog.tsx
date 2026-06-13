"use client";

import { useRef } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Award,
  CircleCheck,
  CircleX,
  Clock,
  GraduationCap,
  Lightbulb,
  RotateCcw,
  Target,
  TriangleAlert,
  Wrench,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import type { EvaluationResult } from "@/lib/types";

const MAX_CHIPS = 8;

function scoreTextClass(score: number) {
  if (score >= 75) return "text-emerald-600 dark:text-emerald-400";
  if (score >= 50) return "text-amber-600 dark:text-amber-400";
  return "text-red-600 dark:text-red-400";
}

function scoreBarClass(score: number) {
  if (score >= 75) return "[&_[data-slot=progress-indicator]]:bg-emerald-500";
  if (score >= 50) return "[&_[data-slot=progress-indicator]]:bg-amber-500";
  return "[&_[data-slot=progress-indicator]]:bg-red-500";
}

function verdictBadgeClass(verdict: EvaluationResult["verdict"]) {
  switch (verdict) {
    case "Strong match":
      return "border-transparent bg-emerald-500/15 text-emerald-700 dark:text-emerald-400";
    case "Good match":
      return "border-transparent bg-sky-500/15 text-sky-700 dark:text-sky-400";
    case "Partial match":
      return "border-transparent bg-amber-500/15 text-amber-700 dark:text-amber-400";
    default:
      return "border-transparent bg-red-500/15 text-red-700 dark:text-red-400";
  }
}

function CategoryRow({
  icon: Icon,
  title,
  score,
  comment,
  children,
}: {
  icon: LucideIcon;
  title: string;
  score: number;
  comment: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <Icon className="size-4 shrink-0 text-muted-foreground" />
        <span className="w-28 shrink-0 text-sm font-medium">{title}</span>
        <Progress value={score} className={cn("flex-1", scoreBarClass(score))} />
        <span
          className={cn(
            "w-8 shrink-0 text-right text-sm font-semibold tabular-nums",
            scoreTextClass(score)
          )}
        >
          {score}
        </span>
      </div>
      <div className="space-y-2 pl-6">
        <p className="text-sm text-muted-foreground">{comment}</p>
        {children}
      </div>
    </div>
  );
}

function ChipList({
  label,
  items,
  tone,
}: {
  label: string;
  items: string[];
  tone: "good" | "bad";
}) {
  if (items.length === 0) return null;
  const shown = items.slice(0, MAX_CHIPS);
  const rest = items.length - shown.length;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-xs font-medium text-muted-foreground">
        {label}:
      </span>
      {shown.map((item) => (
        <Badge
          key={item}
          variant={tone === "bad" ? "destructive" : "outline"}
          className={cn(
            "h-auto whitespace-normal",
            tone === "good" &&
              "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
          )}
        >
          {tone === "good" ? <CircleCheck /> : <CircleX />}
          {item}
        </Badge>
      ))}
      {rest > 0 && (
        <Badge variant="ghost" className="text-muted-foreground">
          +{rest} more
        </Badge>
      )}
    </div>
  );
}

export function ResultsDialog({
  result,
  onReset,
}: {
  result: EvaluationResult | null;
  onReset: () => void;
}) {
  // Focus the header on open so the dialog starts scrolled to the top —
  // otherwise Base UI focuses the first tabbable element (the footer button),
  // and the browser scrolls it into view, opening the dialog at the bottom.
  const headerRef = useRef<HTMLDivElement>(null);

  return (
    <Dialog
      open={result !== null}
      onOpenChange={(open) => {
        if (!open) onReset();
      }}
    >
      <DialogContent
        initialFocus={headerRef}
        className="max-h-[85vh] overflow-y-auto sm:max-w-2xl"
      >
        {result && (
          <>
            <DialogHeader ref={headerRef} tabIndex={-1} className="outline-none">
              <DialogTitle>Evaluation Result</DialogTitle>
            </DialogHeader>

            <div className="flex items-center gap-4 rounded-xl border bg-muted/30 p-4">
              <div className="shrink-0 text-center">
                <p
                  className={cn(
                    "text-4xl font-bold tabular-nums",
                    scoreTextClass(result.overallScore)
                  )}
                >
                  {result.overallScore}
                </p>
                <p className="text-xs text-muted-foreground">out of 100</p>
              </div>
              <div className="space-y-1.5">
                <Badge className={verdictBadgeClass(result.verdict)}>
                  {result.verdict}
                </Badge>
                <p className="text-sm text-muted-foreground">
                  {result.summary}
                </p>
              </div>
            </div>

            <div className="space-y-5">
              <CategoryRow
                icon={Wrench}
                title="Skills"
                score={result.skills.score}
                comment={result.skills.comment}
              >
                <ChipList
                  label="Matched"
                  items={result.skills.matched}
                  tone="good"
                />
                <ChipList
                  label="Missing"
                  items={result.skills.missing}
                  tone="bad"
                />
              </CategoryRow>

              <CategoryRow
                icon={Clock}
                title="Experience"
                score={result.experience.score}
                comment={result.experience.comment}
              >
                <p className="text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">
                    Required:
                  </span>{" "}
                  {result.experience.requiredYears} ·{" "}
                  <span className="font-medium text-foreground">
                    Candidate:
                  </span>{" "}
                  {result.experience.candidateYears}
                </p>
              </CategoryRow>

              <CategoryRow
                icon={Target}
                title="Role Fit"
                score={result.roleFit.score}
                comment={result.roleFit.comment}
              />

              <CategoryRow
                icon={GraduationCap}
                title="Qualifications"
                score={result.qualifications.score}
                comment={result.qualifications.comment}
              >
                <ChipList
                  label="Met"
                  items={result.qualifications.met}
                  tone="good"
                />
                <ChipList
                  label="Not met"
                  items={result.qualifications.unmet}
                  tone="bad"
                />
              </CategoryRow>

              <CategoryRow
                icon={Award}
                title="Certifications"
                score={result.certifications.score}
                comment={result.certifications.comment}
              >
                {result.certifications.requiredInJd && (
                  <>
                    <ChipList
                      label="Matched"
                      items={result.certifications.matched}
                      tone="good"
                    />
                    <ChipList
                      label="Missing"
                      items={result.certifications.missing}
                      tone="bad"
                    />
                  </>
                )}
              </CategoryRow>
            </div>

            {result.insights.length > 0 && (
              <div className="space-y-2 rounded-xl border p-4">
                <p className="flex items-center gap-2 text-sm font-medium">
                  <Lightbulb className="size-4 text-amber-500" />
                  Insights
                </p>
                <ul className="space-y-1.5">
                  {result.insights.map((insight) => (
                    <li
                      key={insight}
                      className="flex items-start gap-2 text-sm text-muted-foreground"
                    >
                      <span className="mt-1.75 size-1 shrink-0 rounded-full bg-foreground/40" />
                      {insight}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {result.redFlags.length > 0 && (
              <Alert variant="destructive">
                <TriangleAlert />
                <AlertTitle>Red flags</AlertTitle>
                <AlertDescription>
                  <ul className="list-disc space-y-1 pl-4">
                    {result.redFlags.map((flag) => (
                      <li key={flag}>{flag}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}

            <DialogFooter>
              <Button onClick={onReset} className="w-full sm:w-auto">
                <RotateCcw />
                Reset &amp; Evaluate Another
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
