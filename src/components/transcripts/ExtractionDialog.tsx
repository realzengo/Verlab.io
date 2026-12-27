"use client";

import { useEffect, useId } from "react";
import { Check, Copy, X } from "lucide-react";
import type { TranscriptRow } from "@/lib/types";
import { Portal } from "@/components/ui/Portal";

function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label="Close" className="vs-edge absolute! right-4 top-4 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-heading">
      <X className="h-4 w-4" />
    </button>
  );
}

// Extracting (segmented meter), failed, and ready states for the job the
// user just started.
export function ExtractionDialog({
  row,
  progress,
  copied,
  onCopy,
  onClose,
  onViewHistory,
}: {
  row: TranscriptRow;
  progress: number;
  copied: boolean;
  onCopy: () => void;
  onClose: () => void;
  onViewHistory: () => void;
}) {
  const titleId = useId();
  const pending = row.status === "queued" || row.status === "processing";

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <Portal>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center px-4 vs-scrim"
        onClick={onClose}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="vs-modal relative w-full max-w-md p-5 text-left sm:p-6"
          onClick={(event) => event.stopPropagation()}
        >
          <CloseButton onClick={onClose} />
          <h3 id={titleId} className="vs-title pr-12 pt-1 text-[24px] leading-none text-heading sm:text-[28px]">
            {pending ? "Reading your video" : row.status === "failed" ? "Extraction failed" : "Transcript ready"}
          </h3>

          {pending ? (
            <>
              <p className="mt-2 text-[15px] text-subtle">You can close this. It keeps going in the background.</p>
              <div className="vs-group mt-5 p-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-medium text-heading">Extracting transcript</span>
                  <span className="text-sm tabular-nums text-subtle">{Math.round(progress)}%</span>
                </div>
                <div
                  role="progressbar"
                  aria-label="Extraction progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={progress}
                  className="mt-3 h-1.5 overflow-hidden rounded-full bg-(--vs-line)"
                >
                  <div
                    className="h-full rounded-full bg-[linear-gradient(90deg,#0b5ed6,#2a93ff)] transition-[width] duration-500 ease-out"
                    style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
                  />
                </div>
              </div>
              <button type="button" onClick={onViewHistory} className="vs-btn-glass mt-4 flex h-11 w-full items-center justify-center text-sm">
                View history
              </button>
            </>
          ) : row.status === "failed" ? (
            <>
              <p className="vs-group mt-5 p-4 text-[15px] leading-6 text-heading">
                {row.error_message || "Couldn't extract that transcript. Try a different link."}
              </p>
              <button type="button" onClick={onClose} className="vs-btn-glass mt-4 flex h-11 w-full items-center justify-center text-sm">
                Close
              </button>
            </>
          ) : (
            <>
              <p className="mt-2 text-[15px] text-subtle">Read it here, or copy it straight away.</p>
              <div className="mt-5 flex gap-2">
                <button type="button" onClick={onCopy} className="vs-btn-glass flex h-11 flex-1 items-center justify-center gap-1.5 whitespace-nowrap px-3 text-sm">
                  {copied ? <Check className="h-4 w-4 shrink-0" /> : <Copy className="h-4 w-4 shrink-0" />}
                  {copied ? "Copied" : "Copy"}
                </button>
                <button type="button" onClick={onClose} className="vs-btn flex h-11 flex-1 items-center justify-center whitespace-nowrap px-3 text-sm">
                  View transcript
                </button>
              </div>
              <button type="button" onClick={onViewHistory} className="mt-4 w-full cursor-pointer text-center text-sm text-subtle transition-colors hover:text-heading">
                View all history
              </button>
            </>
          )}
        </div>
      </div>
    </Portal>
  );
}
