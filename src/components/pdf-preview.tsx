"use client";

import { useEffect, useRef, useState } from "react";
import { LoaderCircle, TriangleAlert } from "lucide-react";

/**
 * Renders a PDF to <canvas> on the client with pdf.js.
 *
 * Why not an <iframe>/<embed>? Those delegate to the browser's built-in PDF
 * viewer, which downloads the file instead of showing it whenever the user's
 * "open PDFs in browser" setting is off. Rendering to canvas ourselves is
 * immune to that setting. pdf.js is imported dynamically so it never runs
 * during SSR, and the worker is served version-matched from /public.
 */
export function PdfPreview({ file }: { file: File }) {
  const pagesRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading"
  );

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");

    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

        const data = new Uint8Array(await file.arrayBuffer());
        if (cancelled) return;

        const pdf = await pdfjs.getDocument({ data }).promise;
        const container = pagesRef.current;
        if (cancelled || !container) {
          void pdf.destroy();
          return;
        }
        container.replaceChildren();

        const targetWidth = container.clientWidth || 600;
        const dpr = window.devicePixelRatio || 1;

        for (let n = 1; n <= pdf.numPages; n++) {
          if (cancelled) break;
          const page = await pdf.getPage(n);
          const base = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({
            scale: (targetWidth / base.width) * dpr,
          });

          const canvas = document.createElement("canvas");
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          canvas.className =
            "mb-2 block w-full rounded-md bg-white shadow-sm last:mb-0";
          const ctx = canvas.getContext("2d");
          if (!ctx) continue;
          container.appendChild(canvas);

          await page.render({ canvas, canvasContext: ctx, viewport }).promise;
        }

        void pdf.destroy();
        if (!cancelled) setStatus("ready");
      } catch (err) {
        console.error("PDF preview failed:", err);
        if (!cancelled) setStatus("error");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [file]);

  return (
    <div className="relative min-h-0 w-full flex-1 overflow-auto rounded-lg border bg-muted/40 p-2">
      <div ref={pagesRef} />
      {status === "loading" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-muted/40">
          <LoaderCircle className="size-5 animate-spin text-muted-foreground" />
          <p className="text-xs text-muted-foreground">Loading preview…</p>
        </div>
      )}
      {status === "error" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center">
          <TriangleAlert className="size-5 text-destructive" />
          <p className="text-sm font-medium">Couldn&apos;t render a preview</p>
          <p className="max-w-xs text-xs text-muted-foreground">
            The file is still valid — its text will be extracted when you
            evaluate.
          </p>
        </div>
      )}
    </div>
  );
}
