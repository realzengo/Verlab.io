"use client";

import { useEffect, useRef, useState } from "react";
import useSWR from "swr";
import { ArrowRight, FileText, Link2 } from "lucide-react";
import type { TranscriptRow } from "@/lib/types";
import { HowItWorks, ToolStage } from "@/components/studio/ToolStage";
import { PlasticButton } from "@/components/ui/plastic-button";
import { TranscriptHistoryTable } from "@/components/transcripts/TranscriptHistoryTable";
import { TranscriptReader, transcriptText } from "@/components/transcripts/TranscriptReader";
import { ExtractionDialog } from "@/components/transcripts/ExtractionDialog";
import { ExportModal } from "@/components/transcripts/ExportModal";
import { TRANSCRIPT_STEPS } from "@/components/transcripts/transcriptSteps";
import {
  TRANSCRIPT_PLATFORMS,
  TRANSCRIPT_PLATFORM_ORDER,
  TranscriptPlatformMark,
} from "@/components/transcripts/platform";
import { detectTranscriptPlatform } from "@/lib/transcript-platform";
import { exportTranscripts } from "@/lib/transcript-export";
import { pollUntilSettled } from "@/lib/polling";
import { isValidUrl } from "@/lib/validation";


type PageView = "history" | "result";

type TranscriptsResponse = { transcripts: TranscriptRow[] };

// Simulated progress for the extraction popup: jumps quickly at first, then
// eases off — never reaching the cap on its own so it doesn't look "done"
// before the real job actually finishes (which snaps it to 100 immediately).
const POPUP_PROGRESS_CAP = 92;
const POPUP_PROGRESS_TIME_CONSTANT_MS = 3_500;
const POPUP_PROGRESS_TICK_MS = 150;

function firstUrl(input: string): string | null {
  const line = input
    .split(/\s+/)
    .map((s) => s.trim())
    .find(Boolean);
  return line ?? null;
}

export default function TranscriptsPage() {
  const [view, setView] = useState<PageView>("history");
  // Cached by request URL -- revisiting /transcripts after navigating to
  // another sidebar tab reuses whatever was already fetched instead of
  // re-requesting the whole history from scratch.
  const {
    data: transcriptsData,
    isLoading: isLoadingRows,
    mutate: mutateRows,
  } = useSWR<TranscriptsResponse>("/api/transcripts");
  const rows = transcriptsData?.transcripts ?? [];
  const [linkInput, setLinkInput] = useState("");
  const [activeRow, setActiveRow] = useState<TranscriptRow | null>(null);
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [popupOpen, setPopupOpen] = useState(false);
  const [popupProgress, setPopupProgress] = useState(0);
  const pollCancelRef = useRef<(() => void) | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const detected = detectTranscriptPlatform(linkInput);

  useEffect(() => {
    return () => pollCancelRef.current?.();
  }, []);

  // Drives the popup's progress bar while a freshly-submitted job is in
  // flight: fast climb early on, decelerating toward the cap. Real
  // completion (in pollUntilSettled) snaps straight to 100.
  const activeRowId = activeRow?.id;
  const activeRowStatus = activeRow?.status;
  useEffect(() => {
    if (!popupOpen || (activeRowStatus !== "queued" && activeRowStatus !== "processing")) return;

    const start = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - start;
      const eased = POPUP_PROGRESS_CAP * (1 - Math.exp(-elapsed / POPUP_PROGRESS_TIME_CONSTANT_MS));
      setPopupProgress(Math.round(eased));
    }, POPUP_PROGRESS_TICK_MS);

    return () => clearInterval(interval);
  }, [popupOpen, activeRowId, activeRowStatus]);

  function openRow(row: TranscriptRow) {
    setActiveRow(row);
    setPopupOpen(false);
    setView("result");
    window.scrollTo({ top: 0 });
  }

  async function handleDeleteRows(ids: string[]) {
    if (activeRow && ids.includes(activeRow.id)) {
      setActiveRow(null);
      setView("history");
    }
    try {
      await mutateRows(
        async (current) => {
          const res = await fetch("/api/transcripts", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ids }),
          });
          if (!res.ok) throw new Error();
          return current ? { transcripts: current.transcripts.filter((row) => !ids.includes(row.id)) } : current;
        },
        {
          optimisticData: (current) => ({
            transcripts: current?.transcripts.filter((row) => !ids.includes(row.id)) ?? [],
          }),
          rollbackOnError: true,
          revalidate: false,
        }
      );
    } catch {
      setError("Couldn't delete. Try again.");
    }
  }

  function startPolling(id: string) {
    pollCancelRef.current?.();
    pollCancelRef.current = pollUntilSettled(
      async () => {
        const res = await fetch(`/api/transcripts/status/${id}`);
        if (!res.ok) throw new Error("Could not check transcript status");
        const { transcript } = await res.json();
        return transcript as TranscriptRow;
      },
      (transcript) => transcript.status === "complete" || transcript.status === "failed",
      (transcript) => {
        mutateRows(
          (current) =>
            current ? { transcripts: current.transcripts.map((r) => (r.id === id ? transcript : r)) } : current,
          { revalidate: false }
        );
        setActiveRow((prev) => (prev?.id === id ? transcript : prev));
        if (transcript.status === "complete") {
          setPopupProgress(100);
        }
      },
      { intervalMs: 1500 }
    );
  }

  const handleExtract = async () => {
    const url = firstUrl(linkInput);
    if (!url) {
      setError("Paste a video link first");
      inputRef.current?.focus();
      return;
    }

    const platform = detectTranscriptPlatform(url);
    if (!platform) {
      setError("Only TikTok, Instagram and YouTube links work here");
      return;
    }
    if (!isValidUrl(url)) {
      setError("That doesn't look like a valid link");
      return;
    }

    setSubmitting(true);
    setError(null);

    const res = await fetch("/api/transcripts/extract", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
    });
    const data = await res.json();
    setSubmitting(false);

    if (!res.ok) {
      setError(data.error ?? "Could not start extraction");
      return;
    }

    setLinkInput("");
    setPopupProgress(0);
    const placeholderRow: TranscriptRow = {
      id: data.id,
      source_url: url,
      platform,
      status: "queued",
      title: null,
      cover_url: null,
      duration_seconds: null,
      video_url: null,
      embed_url: null,
      lines: null,
      error_message: null,
      created_at: new Date().toISOString(),
    };
    setActiveRow(placeholderRow);
    setPopupOpen(true);
    setView("result");
    startPolling(data.id);
    // Prepend locally instead of refetching the whole list -- the server
    // already agrees on the shape (this is exactly what it just created),
    // and startPolling's mutateRows call above will replace it with the
    // real row once the job settles.
    mutateRows(
      (current) => ({ transcripts: [placeholderRow, ...(current?.transcripts ?? [])] }),
      { revalidate: false }
    );
  };

  const handleCopy = async () => {
    if (!activeRow?.lines?.length) return;
    await navigator.clipboard.writeText(transcriptText(activeRow, true));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    // History runs the full content width; the hero centers its own column
    // and the reader stays capped so transcript lines keep a readable length.
    <div className="@container flex w-full flex-col pb-16">
      {view === "result" && activeRow ? (
        <div className="mx-auto w-full max-w-6xl">
          <TranscriptReader key={activeRow.id} row={activeRow} onBack={() => setView("history")} />
        </div>
      ) : (
        <>
          <ToolStage
            pill={
              <>
                <FileText className="h-4 w-4 text-subtle" /> The full text, second by second
              </>
            }
            title="Every word of"
            accent="any video"
            accent3d="any-video"
            text="Paste a TikTok, Instagram or YouTube link and get every word it says, timestamped line by line."
            cards={[
              { scene: "fisherman", tag: "0:04", line: "My father built this boat himself." },
              { scene: "barrel", tag: "0:09", line: "You get about two seconds in there." },
              { scene: "astronaut", tag: "0:12", line: "Nobody expected the horse." },
              { scene: "dancer", tag: "0:17", line: "She practised in the rain on purpose." },
              { scene: "rider", tag: "0:21", line: "And that was only day one." },
            ]}
            titleClass="w-[min(86vw,600px)]"
          >
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (!submitting) handleExtract();
              }}
              className="vs-composer relative rounded-[24px] p-2.5 text-left"
            >
              <div className="flex items-center gap-3 pl-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                  {detected ? (
                    <TranscriptPlatformMark platform={detected} className="h-[18px] w-[18px]" />
                  ) : (
                    <Link2 className="h-5 w-5 text-subtle" strokeWidth={1.75} />
                  )}
                </span>
                <input
                  ref={inputRef}
                  type="text"
                  inputMode="url"
                  autoCapitalize="off"
                  autoCorrect="off"
                  value={linkInput}
                  onChange={(event) => {
                    setLinkInput(event.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Paste a video link"
                  aria-label="Video link"
                  aria-invalid={Boolean(error)}
                  className="h-12 min-w-0 flex-1 bg-transparent text-base text-heading outline-none placeholder:text-subtle"
                />
                <PlasticButton
                  type="submit"
                  className="h-12 shrink-0 rounded-full px-6"
                  text="Extract"
                  trailing={<ArrowRight className="h-4 w-4" strokeWidth={2} />}
                  loading={submitting}
                  loadingText="Starting"
                />
              </div>
            </form>

            {/* One line under the field so nothing jumps: what's wrong, the
                detected platform, or which platforms work. */}
            <div className="mt-4 flex min-h-6 flex-wrap items-center justify-center gap-x-3 gap-y-2 text-sm">
              {error ? (
                <p className="text-danger">{error}</p>
              ) : detected ? (
                <span className="flex items-center gap-1.5 font-medium text-heading">
                  <TranscriptPlatformMark platform={detected} className="h-4 w-4" />
                  {TRANSCRIPT_PLATFORMS[detected].label} video
                </span>
              ) : (
                <span className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-subtle">
                  Works with
                  {TRANSCRIPT_PLATFORM_ORDER.map((platform) => (
                    <span key={platform} className="flex items-center gap-1.5 text-heading">
                      <TranscriptPlatformMark platform={platform} className="h-4 w-4" />
                      {TRANSCRIPT_PLATFORMS[platform].label}
                    </span>
                  ))}
                </span>
              )}
            </div>
          </ToolStage>

          <div className="mt-12 sm:mt-16">
            <TranscriptHistoryTable
              rows={rows}
              isLoading={isLoadingRows}
              onOpenRow={openRow}
              onDeleteRows={handleDeleteRows}
              onExportAll={() => setExportModalOpen(true)}
            />
          </div>

          <HowItWorks title="From a link to every line" className="mt-16 sm:mt-24" steps={TRANSCRIPT_STEPS} />
        </>
      )}

      {popupOpen && activeRow && (
        <ExtractionDialog
          row={activeRow}
          progress={popupProgress}
          copied={copied}
          onCopy={handleCopy}
          onClose={() => setPopupOpen(false)}
          onViewHistory={() => {
            setPopupOpen(false);
            setView("history");
          }}
        />
      )}

      <ExportModal
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        count={rows.length}
        onExport={(format) => exportTranscripts(rows, format)}
      />
    </div>
  );
}
