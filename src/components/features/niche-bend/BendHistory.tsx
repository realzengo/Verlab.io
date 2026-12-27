"use client";

import { useEffect, useState } from "react";
import { ChevronDown, X } from "lucide-react";
import { deleteBendHistoryItem, fetchBendHistory } from "@/lib/api/niche-bend";
import type { NicheBendHistoryItem, NicheBendJobStatus } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ChannelAvatar } from "./ChannelAvatar";
import { SopPreviewModal } from "./SopPreviewModal";

// In-progress states pulse because they really are live; finished ones hold still.
const STATUS_META: Record<NicheBendJobStatus, { label: string; dot: string }> = {
  opening_channel: { label: "Analyzing", dot: "bg-primary animate-pulse" },
  reading_videos: { label: "Analyzing", dot: "bg-primary animate-pulse" },
  identifying_format: { label: "Analyzing", dot: "bg-primary animate-pulse" },
  generating_bends: { label: "Analyzing", dot: "bg-primary animate-pulse" },
  ready: { label: "Bends ready", dot: "bg-warning" },
  generating_sop: { label: "Writing SOP", dot: "bg-primary animate-pulse" },
  sop_ready: { label: "SOP ready", dot: "bg-success" },
  failed: { label: "Failed", dot: "bg-danger" },
};

const COLLAPSED_COUNT = 6;

function formatTimeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks}w ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(days / 365)}y ago`;
}

function StatusLabel({ status }: { status: NicheBendJobStatus }) {
  const meta = STATUS_META[status];
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-body">
      <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} />
      {meta.label}
    </span>
  );
}

const GRID = "grid grid-cols-1 gap-2.5 sm:gap-3 md:grid-cols-2 xl:grid-cols-3";

function HistorySkeleton() {
  return (
    <div className={GRID}>
      {[0, 1, 2].map((i) => (
        <div key={i} className="vs-group flex items-center gap-3.5 p-3.5">
          <span className="h-14 w-14 shrink-0 animate-pulse rounded-full bg-(--vs-grey-hover)" />
          <div className="min-w-0 flex-1 space-y-2.5">
            <span className="block h-3.5 w-40 max-w-full animate-pulse rounded-full bg-(--vs-grey-hover)" />
            <span className="block h-3 w-28 animate-pulse rounded-full bg-(--vs-grey-hover)" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function BendHistory({ onResume }: { onResume: (item: NicheBendHistoryItem) => void }) {
  const [items, setItems] = useState<NicheBendHistoryItem[] | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [previewJobId, setPreviewJobId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchBendHistory()
      .then((data) => {
        if (!cancelled) setItems(data);
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (items === null) return <HistorySkeleton />;
  if (items.length === 0) return null;

  const visible = expanded ? items : items.slice(0, COLLAPSED_COUNT);

  const confirmDelete = async (jobId: string) => {
    setDeleteError(null);
    try {
      await deleteBendHistoryItem(jobId);
      setItems((prev) => (prev ? prev.filter((entry) => entry.jobId !== jobId) : prev));
    } catch {
      setDeleteError("Couldn't delete. Try again.");
    }
  };

  const pendingDeleteItem = items.find((entry) => entry.jobId === pendingDeleteId) ?? null;

  return (
    <div className="w-full text-left">
      {deleteError && <p className="mb-3 text-sm text-danger">{deleteError}</p>}

        <div className="flex items-end justify-between gap-4">
          <h2 className="vs-title text-[26px] leading-none text-heading sm:text-[32px]">Recent bends</h2>
          <span className="text-sm tabular-nums text-subtle">
            {items.length} {items.length === 1 ? "bend" : "bends"}
          </span>
        </div>
        <ol className={cn(GRID, "mt-5")}>
          {visible.map((item) => {
            const name = item.channelName ?? item.sourceUrl ?? "Untitled channel";
            const openItem = () => (item.status === "sop_ready" ? setPreviewJobId(item.jobId) : onResume(item));

            return (
              <li
                key={item.jobId}
                role="button"
                tabIndex={0}
                onClick={openItem}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    openItem();
                  }
                }}
                aria-label={item.status === "sop_ready" ? `View SOP for ${name}` : `Resume bend for ${name}`}
                className="vs-group group relative flex min-w-0 cursor-pointer items-center gap-3.5 p-3.5 pr-11 outline-none transition-colors duration-200 hover:bg-(--vs-grey-hover) focus-visible:ring-2 focus-visible:ring-primary/60"
              >
                <ChannelAvatar name={name} avatarUrl={item.avatarUrl ?? undefined} platform={item.platform} size={56} />

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-heading">{name}</p>
                  <p className="truncate text-sm text-subtle">
                    {item.chosenBend ? (
                      <>
                        Bent into <span className="text-body">{item.chosenBend.nicheName}</span>
                      </>
                    ) : item.status === "failed" ? (
                      "Couldn't analyze this channel"
                    ) : (
                      (item.detectedNiche ?? "Analyzing the channel")
                    )}
                  </p>
                  <p className="mt-1.5 flex items-center gap-2 text-xs text-subtle">
                    <StatusLabel status={item.status} />
                    <span aria-hidden="true">·</span>
                    <span className="whitespace-nowrap tabular-nums">{formatTimeAgo(item.updatedAt)}</span>
                  </p>
                </div>

                <div className="absolute top-2 right-2">
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      setPendingDeleteId(item.jobId);
                    }}
                    aria-label={`Delete the bend for ${name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-subtle opacity-0 transition-[opacity,color,background-color] duration-150 hover:bg-danger-tint hover:text-danger focus-visible:opacity-100 group-hover:opacity-100 max-sm:opacity-100"
                  >
                    <X className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                </div>
              </li>
            );
          })}
        </ol>

      {items.length > COLLAPSED_COUNT && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="vs-btn-glass mx-auto mt-5 flex h-10 px-4 text-sm"
        >
          {expanded ? "Show less" : `Show ${items.length - COLLAPSED_COUNT} more`}
          <ChevronDown
            className={cn("h-4 w-4 transition-transform duration-200", expanded && "rotate-180")}
            strokeWidth={1.75}
          />
        </button>
      )}

      <SopPreviewModal jobId={previewJobId} onClose={() => setPreviewJobId(null)} />

      <ConfirmDialog
        isOpen={pendingDeleteId !== null}
        onClose={() => setPendingDeleteId(null)}
        onConfirm={() => {
          if (pendingDeleteId) void confirmDelete(pendingDeleteId);
        }}
        title="Delete this bend?"
        description={`${pendingDeleteItem?.channelName ?? pendingDeleteItem?.sourceUrl ?? "It"} goes for good. This can't be undone.`}
        confirmLabel="Delete"
        danger
      />
    </div>
  );
}
