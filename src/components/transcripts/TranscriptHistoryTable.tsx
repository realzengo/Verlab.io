"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { createPortal } from "react-dom";
import { Download, Eye, Loader2, MoreHorizontal, Search, Trash2, X } from "lucide-react";
import type { TranscriptRow, TranscriptRowStatus } from "@/lib/types";
import type { TranscriptPlatform } from "@/lib/transcript-platform";
import { Checkbox } from "@/components/ui/Checkbox";
import { PillTabs, QuietSelect } from "@/components/studio/Gallery";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  TRANSCRIPT_PLATFORMS,
  TRANSCRIPT_PLATFORM_ORDER,
  TranscriptPlatformMark,
  displayUrl,
  formatCreated,
  formatDuration,
} from "@/components/transcripts/platform";
import { cn } from "@/lib/utils";

type PlatformFilterValue = "all" | TranscriptPlatform;
type StatusFilterValue = "all" | TranscriptRowStatus;

const STATUS_LABEL: Record<TranscriptRowStatus, string> = {
  complete: "Complete",
  processing: "Extracting",
  queued: "Queued",
  failed: "Failed",
};

const STATUS_OPTIONS: { value: StatusFilterValue; label: string }[] = [
  { value: "all", label: "All" },
  ...(["complete", "processing", "queued", "failed"] as const).map((value) => ({ value, label: STATUS_LABEL[value] })),
];

const PLATFORM_OPTIONS: { value: PlatformFilterValue; label: string }[] = [
  { value: "all", label: "All platforms" },
  ...TRANSCRIPT_PLATFORM_ORDER.map((value) => ({ value, label: TRANSCRIPT_PLATFORMS[value].label })),
];

const QUIET_BUTTON =
  "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[10px] vs-edge px-3.5 text-[13px] font-medium text-heading outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40 disabled:pointer-events-none disabled:opacity-50";

const MENU_SURFACE =
  "vs-pop vs-pop-in rounded-2xl p-1.5";

const MENU_ITEM =
  "flex h-8 w-full items-center gap-2 rounded-nested-8 px-2.5 text-left text-[13px] font-medium text-body outline-none transition-colors hover:bg-(--app-fill) hover:text-heading focus-visible:bg-(--app-fill) disabled:pointer-events-none disabled:opacity-40";

function downloadTxt(row: TranscriptRow) {
  if (!row.lines?.length) return;
  const text = row.lines.map((line) => `[${line.timestamp}] ${line.text}`).join("\n");
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${(row.title || "transcript").replace(/[\\/:*?"<>|]+/g, " ").trim()}.txt`;
  link.click();
  URL.revokeObjectURL(url);
}

function useDismiss(open: boolean, onClose: () => void, refs: React.RefObject<HTMLElement | null>[]) {
  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: MouseEvent) {
      if (refs.some((ref) => ref.current?.contains(event.target as Node))) return;
      onClose();
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose, refs]);
}

function Cover({ row }: { row: TranscriptRow }) {
  const [failed, setFailed] = useState(false);
  const pending = row.status === "queued" || row.status === "processing";

  return (
    <div className="relative flex h-24 w-[68px] shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-(--vs-grey)">
      {row.cover_url && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={row.cover_url}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
      ) : pending ? (
        <Loader2 className="h-5 w-5 animate-spin text-subtle" />
      ) : (
        <TranscriptPlatformMark platform={row.platform} className="h-6 w-6 opacity-80" />
      )}
      <span className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-black/5 dark:ring-white/10" />
    </div>
  );
}

// Rendered through a portal: the list clips its rounded corners, which would
// otherwise cut the menu off. Opens below the trigger, or above it when the
// row sits near the bottom of the viewport.
const ROW_MENU_HEIGHT = 124;

function RowMenu({ row, onOpen, onDelete }: { row: TranscriptRow; onOpen: () => void; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  const [style, setStyle] = useState<CSSProperties | null>(null);
  const anchorRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const refs = useMemo(() => [anchorRef, menuRef], []);
  useDismiss(open, () => setOpen(false), refs);

  useLayoutEffect(() => {
    if (!open || !anchorRef.current) return;
    function update() {
      const rect = anchorRef.current!.getBoundingClientRect();
      const flip = rect.bottom + ROW_MENU_HEIGHT + 8 > window.innerHeight;
      setStyle({
        position: "fixed",
        right: window.innerWidth - rect.right,
        zIndex: 60,
        ...(flip ? { bottom: window.innerHeight - rect.top + 4 } : { top: rect.bottom + 4 }),
      });
    }
    update();
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [open]);

  return (
    <>
      <button
        ref={anchorRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="More actions"
        aria-haspopup="menu"
        aria-expanded={open}
        className={cn(
          "relative z-10 flex h-8 w-8 items-center justify-center rounded-lg text-subtle outline-none transition-colors hover:bg-(--app-fill-strong) hover:text-heading focus-visible:ring-2 focus-visible:ring-primary/40",
          open && "bg-(--app-fill-strong) text-heading"
        )}
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {open &&
        style &&
        createPortal(
          <div ref={menuRef} role="menu" style={style} className={cn(MENU_SURFACE, "w-48 nest-r-12 nest-b-1 nest-p-1")}>
            <button
              type="button"
              role="menuitem"
              disabled={row.status !== "complete"}
              onClick={() => {
                onOpen();
                setOpen(false);
              }}
              className={MENU_ITEM}
            >
              <Eye className="h-4 w-4 text-subtle" />
              View transcript
            </button>
            <button
              type="button"
              role="menuitem"
              disabled={!row.lines?.length}
              onClick={() => {
                downloadTxt(row);
                setOpen(false);
              }}
              className={MENU_ITEM}
            >
              <Download className="h-4 w-4 text-subtle" />
              Download .txt
            </button>
            <div role="separator" className="-mx-1 my-1 h-px bg-hairline" />
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onDelete();
                setOpen(false);
              }}
              className={cn(MENU_ITEM, "text-danger hover:bg-danger-tint hover:text-danger")}
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
          </div>,
          document.body
        )}
    </>
  );
}

function StatusLine({ row }: { row: TranscriptRow }) {
  if (row.status === "failed") {
    return (
      <p className="truncate text-xs leading-4 text-danger" title={row.error_message ?? undefined}>
        {row.error_message ? `Failed: ${row.error_message}` : "Failed"}
      </p>
    );
  }
  if (row.status !== "complete") return <p className="text-xs leading-4 text-primary">{STATUS_LABEL[row.status]}</p>;
  const first = row.lines?.[0]?.text;
  return first ? <p className="truncate text-xs leading-4 text-subtle">{first}</p> : null;
}

const GRID = "grid grid-cols-1 gap-2.5 sm:gap-3 md:grid-cols-2 xl:grid-cols-3";

function SkeletonCards() {
  return (
    <div className={GRID}>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="vs-group flex items-center gap-3.5 p-2.5">
          <Skeleton className="h-24 w-[68px] shrink-0 rounded-[10px]" />
          <div className="flex min-w-0 flex-1 flex-col gap-2.5">
            <Skeleton className={cn("h-3.5 rounded-full", ["w-4/5", "w-3/5", "w-2/3"][i % 3])} />
            <Skeleton className="h-3 w-24 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TranscriptHistoryTable({
  rows,
  isLoading = false,
  onRetry,
  retrying = false,
  onOpenRow,
  onDeleteRows,
  onExportAll,
}: {
  rows: TranscriptRow[];
  isLoading?: boolean;
  /** Set when the history could not be read: an empty list would be a lie. */
  onRetry?: () => void;
  retrying?: boolean;
  onOpenRow: (row: TranscriptRow) => void;
  onDeleteRows: (ids: string[]) => void | Promise<void>;
  onExportAll: () => void;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>("all");
  const [platformFilter, setPlatformFilter] = useState<PlatformFilterValue>("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState(false);
  const [pendingDeleteIds, setPendingDeleteIds] = useState<string[] | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (statusFilter !== "all" && row.status !== statusFilter) return false;
      if (platformFilter !== "all" && row.platform !== platformFilter) return false;
      if (q && !`${row.title ?? ""} ${row.source_url}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [rows, search, statusFilter, platformFilter]);

  const allSelected = filtered.length > 0 && filtered.every((row) => selected.has(row.id));
  const isFiltered = search.trim() !== "" || statusFilter !== "all" || platformFilter !== "all";

  function toggleSelectAll() {
    setSelected((prev) => {
      const next = new Set(prev);
      filtered.forEach((row) => (allSelected ? next.delete(row.id) : next.add(row.id)));
      return next;
    });
  }

  function toggleRow(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function exportSelected() {
    const selectedRows = filtered.filter((row) => selected.has(row.id) && row.lines?.length);
    selectedRows.forEach((row, index) => setTimeout(() => downloadTxt(row), index * 150));
  }

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
    setPlatformFilter("all");
  }

  async function confirmDelete() {
    const ids = pendingDeleteIds;
    if (!ids) return;

    setDeleting(true);
    try {
      await onDeleteRows(ids);
      setSelected((prev) => {
        const next = new Set(prev);
        ids.forEach((id) => next.delete(id));
        return next;
      });
    } finally {
      setDeleting(false);
      setPendingDeleteIds(null);
    }
  }

  const hasRows = !isLoading && rows.length > 0;

  return (
    <section className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="vs-title text-[26px] leading-none text-heading sm:text-[32px]">History</h2>
        {hasRows && (
          <div className="flex items-center gap-2">
            <label className="vs-input flex h-9 min-w-0 flex-1 items-center gap-2 rounded-[10px]! px-3 sm:w-64 sm:flex-none">
              <Search className="h-4 w-4 shrink-0 text-subtle" />
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search"
                aria-label="Search transcripts"
                className="w-full min-w-0 bg-transparent text-sm text-heading outline-none placeholder:text-subtle"
              />
            </label>
            <button type="button" onClick={onExportAll} className={QUIET_BUTTON}>
              <Download className="h-3.5 w-3.5 text-subtle" />
              Export all
            </button>
          </div>
        )}
      </div>

      {hasRows && (
        <div className="flex min-h-11 flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <PillTabs label="Status" tabs={STATUS_OPTIONS} value={statusFilter} onChange={setStatusFilter} />

          {/* The count and the selection actions share one slot, so the
              toolbar never grows a second row when something is selected. */}
          <div className="flex min-h-9 items-center gap-1.5">
            {selected.size > 0 ? (
              <>
                <span className="mr-1 text-sm font-medium tabular-nums text-heading">{selected.size} selected</span>
                <button type="button" onClick={toggleSelectAll} className={QUIET_BUTTON}>
                  {allSelected ? "Deselect all" : "Select all"}
                </button>
                <button type="button" onClick={exportSelected} className={QUIET_BUTTON}>
                  <Download className="h-3.5 w-3.5 text-subtle" />
                  <span className="max-sm:sr-only">Download</span>
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setPendingDeleteIds(Array.from(selected))}
                  className={cn(QUIET_BUTTON, "text-danger")}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span className="max-sm:sr-only">Delete</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelected(new Set())}
                  aria-label="Clear selection"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] text-subtle transition-colors hover:bg-(--vs-fill) hover:text-heading"
                >
                  <X className="h-4 w-4" />
                </button>
              </>
            ) : (
              <>
                <span className="mr-1 text-sm tabular-nums text-subtle max-sm:order-last max-sm:ml-auto">
                  {isFiltered ? `${filtered.length} of ${rows.length}` : `${rows.length} ${rows.length === 1 ? "transcript" : "transcripts"}`}
                </span>
                <div className="-mr-3 max-sm:-ml-3">
                  <QuietSelect label="Platform" value={platformFilter} options={PLATFORM_OPTIONS} onChange={setPlatformFilter} />
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {isLoading ? (
        <SkeletonCards />
      ) : onRetry && rows.length === 0 ? (
        <div className="vs-group rounded-[20px]! px-6 py-16 text-center">
          <p className="vs-title text-lg text-heading">Your history didn&apos;t load</p>
          <p className="mt-1.5 text-balance text-sm text-subtle">Nothing is lost. Check your connection and try again.</p>
          <button type="button" disabled={retrying} onClick={onRetry} className="vs-btn mt-6 h-10 px-5 text-sm">
            {retrying ? "Trying…" : "Try again"}
          </button>
        </div>
      ) : rows.length === 0 ? (
        <div className="vs-group rounded-[20px]! px-6 py-16 text-center">
          <p className="vs-title text-lg text-heading">No transcripts yet</p>
          <p className="mt-1.5 text-sm text-subtle">Paste a link above and your first one will appear here</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="vs-group rounded-[20px]! px-6 py-14 text-center">
          <p className="text-sm font-medium text-heading">Nothing matches these filters</p>
          <button type="button" onClick={clearFilters} className={cn(QUIET_BUTTON, "mt-4")}>
            Clear filters
          </button>
        </div>
      ) : (
        <ul className={GRID}>
          {filtered.map((row) => {
            const isComplete = row.status === "complete";
            const isSelected = selected.has(row.id);
            const duration = formatDuration(row.duration_seconds);

            return (
              <li
                key={row.id}
                className={cn(
                  "vs-group group relative flex min-w-0 items-center gap-3.5 p-2.5 transition-[background-color,box-shadow] duration-200",
                  isComplete && "hover:bg-(--vs-grey-hover)",
                  isSelected && "shadow-[inset_0_0_0_1.5px_var(--color-primary)]"
                )}
              >
                <Cover row={row} />

                {/* The box sits on the cover: on pointing, or once anything is picked. */}
                <div
                  className={cn(
                    "vs-plate absolute top-3.5 left-3.5 z-10 flex rounded-[7px] p-1 transition-opacity duration-150 focus-within:opacity-100",
                    selected.size === 0 && "[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
                  )}
                >
                  <Checkbox checked={isSelected} onChange={() => toggleRow(row.id)} aria-label={`Select ${row.title ?? "transcript"}`} />
                </div>

                <div className="flex min-w-0 flex-1 flex-col gap-1.5 self-stretch py-1">
                  {/* The title is the card's link: its ::after covers the whole
                      card, so it opens on click while the box and the menu
                      (z-10) stay on top. */}
                  <button
                    type="button"
                    disabled={!isComplete}
                    onClick={() => onOpenRow(row)}
                    className="line-clamp-2 pr-8 text-left text-sm leading-5 font-medium break-words text-heading outline-none after:absolute after:inset-0 after:rounded-[inherit] focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-primary/60 enabled:cursor-pointer disabled:cursor-default"
                  >
                    {row.title ?? displayUrl(row.source_url)}
                  </button>
                  <StatusLine row={row} />
                  <p className="mt-auto flex min-w-0 items-center gap-1.5 text-xs leading-4 whitespace-nowrap text-subtle">
                    <TranscriptPlatformMark platform={row.platform} className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate tabular-nums">
                      {[TRANSCRIPT_PLATFORMS[row.platform].label, duration, formatCreated(row.created_at)].filter(Boolean).join(" · ")}
                    </span>
                  </p>
                </div>

                <div className="absolute top-2 right-2 z-10">
                  <RowMenu row={row} onOpen={() => onOpenRow(row)} onDelete={() => setPendingDeleteIds([row.id])} />
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        isOpen={pendingDeleteIds !== null}
        onClose={() => setPendingDeleteIds(null)}
        onConfirm={confirmDelete}
        title={pendingDeleteIds?.length === 1 ? "Delete this transcript?" : `Delete ${pendingDeleteIds?.length ?? 0} transcripts?`}
        description={
          pendingDeleteIds?.length === 1
            ? `${rows.find((row) => row.id === pendingDeleteIds[0])?.title || "It"} goes for good. This can't be undone.`
            : "They go for good. This can't be undone."
        }
        confirmLabel={deleting ? "Deleting…" : "Delete"}
        danger
      />
    </section>
  );
}
