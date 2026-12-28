"use client";

import { Fragment, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Copy, FileDown, Loader2, X } from "lucide-react";
import { pollStatus } from "@/lib/api/niche-bend";
import type { NicheBendSopResult } from "@/lib/types";
import { formatSopAsMarkdown } from "@/lib/niche-bend/markdown";
import { slugifySopTitle } from "@/lib/niche-bend/sop-blocks";
import { downloadBlob } from "@/lib/utils";

function renderInline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
  return parts.map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={i} className="font-semibold text-heading">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    )
  );
}

type SopPart = { heading: string; lines: string[] };

// The title, subtitle, and one-line promise already show in the dialog's
// header, so the document starts at its first real section.
function splitParts(markdown: string): SopPart[] {
  const parts: SopPart[] = [];
  for (const raw of markdown.split("\n")) {
    const line = raw.trim();
    if (line.startsWith("## ")) parts.push({ heading: line.slice(3).replace(/^\d+\.\s*/, ""), lines: [] });
    else if (line && parts.length > 0) parts[parts.length - 1].lines.push(line);
  }
  return parts;
}

function SopLine({ line }: { line: string }) {
  if (line.startsWith("### ")) {
    return <h4 className="mt-3 text-base leading-6 font-semibold text-heading first:mt-0">{line.slice(4)}</h4>;
  }
  if (line.startsWith("_") && line.endsWith("_") && line.length > 1) {
    return <p className="text-[13px] leading-5 text-subtle">{line.slice(1, -1)}</p>;
  }
  return <p className="text-[15px] leading-6 text-body">{renderInline(line.startsWith("- ") ? line.slice(2) : line)}</p>;
}

function SopDocument({ markdown }: { markdown: string }) {
  return (
    <div className="flex flex-col gap-2">
      {splitParts(markdown).map((part, i) => (
        <section key={i} className="vs-group p-4 sm:p-5">
          <h3 className="vs-title text-[20px] leading-none text-heading">{part.heading}</h3>
          <div className="mt-3 flex flex-col gap-1.5">
            {part.lines.map((line, j) => (
              <SopLine key={j} line={line} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export function SopPreviewModal({ jobId, onClose }: { jobId: string | null; onClose: () => void }) {
  const [result, setResult] = useState<{ jobId: string; sop: NicheBendSopResult | null } | null>(null);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState(false);

  useEffect(() => {
    if (!jobId) return;
    let cancelled = false;
    pollStatus(jobId)
      .then((status) => {
        if (cancelled) return;
        setResult({ jobId, sop: status.sop ?? null });
      })
      .catch(() => {
        if (!cancelled) setResult({ jobId, sop: null });
      });
    return () => {
      cancelled = true;
    };
  }, [jobId]);

  const sop = jobId && result?.jobId === jobId ? result.sop : null;
  const loading = jobId !== null && result?.jobId !== jobId;
  const error = jobId !== null && result?.jobId === jobId && result.sop === null;

  useEffect(() => {
    if (!jobId) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [jobId, onClose]);

  if (!jobId || typeof document === "undefined") return null;

  const handleCopy = async () => {
    if (!sop) return;
    await navigator.clipboard.writeText(formatSopAsMarkdown(sop));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleDownload = async () => {
    if (!sop) return;
    setDownloading(true);
    setDownloadError(false);
    try {
      const { buildSopDocxBlob } = await import("@/lib/niche-bend/export-docx"); // heavy: only on the click
      const blob = await buildSopDocxBlob(sop);
      downloadBlob(blob, `${slugifySopTitle(sop.content.title)}.docx`);
    } catch {
      setDownloadError(true);
      setTimeout(() => setDownloadError(false), 2000);
    } finally {
      setDownloading(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 vs-scrim"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={sop?.content.title ?? "SOP"}
        className="vs-modal flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 px-5 pt-6 pb-5 sm:px-7 sm:pt-7">
          <div className="min-w-0">
            <h2 className="vs-title text-balance text-[28px] leading-none text-heading sm:text-[34px]">
              {sop?.content.title ?? "SOP"}
            </h2>
            {sop && <p className="mt-2 text-[15px] leading-6 text-subtle">{sop.content.onelinePromise}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="vs-edge flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-heading"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-2 sm:px-7">
          {error && <p className="pb-6 text-sm text-danger">Couldn&rsquo;t load this SOP. It may have been deleted.</p>}
          {loading && (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-subtle">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading SOP…
            </div>
          )}
          {sop && <SopDocument markdown={formatSopAsMarkdown(sop)} />}
        </div>

        <div className="flex items-center gap-2 px-5 py-5 sm:justify-end sm:px-7">
          <button
            type="button"
            onClick={handleDownload}
            disabled={!sop || downloading}
            className="vs-btn-glass h-11 px-4 text-sm max-sm:flex-1"
          >
            {downloading ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" /> : <FileDown className="h-4 w-4 shrink-0" />}
            {downloadError ? "Download failed" : "Download DOCX"}
          </button>
          <button type="button" onClick={handleCopy} disabled={!sop} className="vs-btn h-11 px-6 text-sm max-sm:flex-1">
            {copied ? <Check className="h-4 w-4 shrink-0" /> : <Copy className="h-4 w-4 shrink-0" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
