"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FileText, FileUp, TriangleAlert, X } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { PdfPreview } from "@/components/pdf-preview";
import { cn } from "@/lib/utils";
import type { ResumeInput } from "@/lib/types";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // keep in sync with /api/extract

interface SelectedFile {
  file: File;
  type: "pdf" | "docx";
}

function formatSize(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ResumePanel({
  onResumeChange,
}: {
  onResumeChange: (input: ResumeInput | null) => void;
}) {
  const [tab, setTab] = useState<"paste" | "upload">("paste");
  const [pasted, setPasted] = useState("");
  const [selected, setSelected] = useState<SelectedFile | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (tab === "upload") {
      onResumeChange(selected ? { kind: "file", file: selected.file } : null);
    } else {
      onResumeChange(pasted.trim() ? { kind: "text", text: pasted } : null);
    }
  }, [tab, pasted, selected, onResumeChange]);

  const handleFile = useCallback((file: File) => {
    setFileError(null);
    const name = file.name.toLowerCase();
    const type = name.endsWith(".pdf")
      ? ("pdf" as const)
      : name.endsWith(".docx")
        ? ("docx" as const)
        : null;
    if (!type) {
      setFileError("Only PDF and DOCX files are accepted.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setFileError("File is too large. Maximum size is 5 MB.");
      return;
    }
    setSelected({ file, type });
  }, []);

  return (
    <Card className="flex min-h-0 flex-col">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="size-4 text-muted-foreground" />
          Resume
        </CardTitle>
        <CardDescription>
          Paste the resume text or upload a PDF / DOCX file.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex min-h-0 flex-1 flex-col">
        <Tabs
          value={tab}
          onValueChange={(value) => setTab(value as "paste" | "upload")}
          className="min-h-0 flex-1"
        >
          <TabsList className="w-full shrink-0">
            <TabsTrigger value="paste">Paste</TabsTrigger>
            <TabsTrigger value="upload">Upload</TabsTrigger>
          </TabsList>

          <TabsContent value="paste" className="flex min-h-0 flex-col">
            <Textarea
              value={pasted}
              onChange={(e) => setPasted(e.target.value)}
              placeholder="Paste the full resume text here…"
              className="min-h-0 flex-1 resize-none field-sizing-fixed"
            />
            <p className="mt-1.5 shrink-0 text-xs text-muted-foreground">
              {pasted.trim().length.toLocaleString()} characters
            </p>
          </TabsContent>

          <TabsContent value="upload" className="flex min-h-0 flex-col gap-3">
            {fileError && (
              <Alert variant="destructive" className="shrink-0">
                <TriangleAlert />
                <AlertTitle>Invalid file</AlertTitle>
                <AlertDescription>{fileError}</AlertDescription>
              </Alert>
            )}

            {selected ? (
              <div className="flex min-h-0 flex-1 flex-col gap-3">
                <div className="flex shrink-0 items-center gap-2">
                  <Badge variant="secondary" className="max-w-[55%]">
                    <FileText />
                    <span className="truncate">{selected.file.name}</span>
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {selected.type.toUpperCase()} ·{" "}
                    {formatSize(selected.file.size)}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="ml-auto"
                    onClick={() => {
                      setSelected(null);
                      setFileError(null);
                    }}
                    aria-label="Remove file"
                  >
                    <X />
                  </Button>
                </div>
                {selected.type === "pdf" ? (
                  <PdfPreview file={selected.file} />
                ) : (
                  <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 rounded-lg border bg-muted/30 p-6 text-center">
                    <div className="flex size-12 items-center justify-center rounded-lg bg-primary/10">
                      <FileText className="size-6 text-primary" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-medium">
                        {selected.file.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        DOCX · {formatSize(selected.file.size)}
                      </p>
                    </div>
                    <p className="max-w-xs text-xs text-muted-foreground">
                      Browsers can&apos;t display DOCX files inline. The text
                      will be extracted automatically when you evaluate.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div
                role="button"
                tabIndex={0}
                onClick={() => inputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    inputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) handleFile(file);
                }}
                className={cn(
                  "flex min-h-0 flex-1 cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed text-center transition-colors",
                  dragging
                    ? "border-primary bg-primary/5"
                    : "border-border hover:bg-muted/50"
                )}
              >
                <FileUp className="size-8 text-muted-foreground" />
                <div className="space-y-1 px-6">
                  <p className="text-sm font-medium">
                    Click to upload or drag &amp; drop
                  </p>
                  <p className="text-xs text-muted-foreground">
                    PDF or DOCX, up to 5 MB. Scanned (image-only) PDFs are not
                    supported.
                  </p>
                </div>
              </div>
            )}

            <input
              ref={inputRef}
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
                e.target.value = "";
              }}
            />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
