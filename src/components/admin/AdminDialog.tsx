"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// Form parts shared by every admin dialog, so fields and actions read the
// same everywhere. Inputs take their 8px radius and focus ring from the
// `.admin-theme input` rules in globals.css.
export const ADMIN_FIELD =
  "h-[38px] w-full border border-transparent bg-(--vs-fill) px-3 text-sm text-heading outline-none transition-[border-color,box-shadow,background-color] hover:bg-(--vs-fill-hover) duration-150 placeholder:text-subtle";
export const ADMIN_LABEL = "mb-1.5 block text-[13px] font-medium text-heading";
export const ADMIN_HINT = "mt-1.5 text-[12px] leading-[1.45] text-subtle";

const BUTTON =
  "inline-flex h-10 items-center justify-center gap-1.5 rounded-[10px] px-4 text-sm font-medium transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-(--admin-float) disabled:pointer-events-none disabled:opacity-50";
export const ADMIN_BUTTON = {
  secondary: cn(
    BUTTON,
    "vs-btn-glass"
  ),
  primary: cn(
    BUTTON,
    "vs-btn"
  ),
  danger: cn(
    BUTTON,
    "vs-btn vs-btn-danger"
  ),
};

/**
 * The admin's one modal. A soft scrim, a floating sheet that rises in, an
 * icon tile beside the title, then the caller's body and footer. Rendered
 * into the admin root so it keeps the admin tokens and sits above the shell.
 */
export function AdminDialog({
  open,
  onClose,
  title,
  description,
  icon: Icon,
  media,
  tone = "default",
  size = "sm",
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  icon?: LucideIcon;
  /** In place of the icon tile, e.g. the user's avatar the dialog acts on. */
  media?: ReactNode;
  tone?: "default" | "danger";
  size?: "sm" | "md";
  /** Usually <AdminDialogBody> and <AdminDialogFooter>, inside a <form>. */
  children: ReactNode;
}) {
  const titleId = useId();
  const descId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  // Closes only when a click starts and ends on the scrim, so dragging a text
  // selection out of a field never dismisses the form.
  const downOnScrim = useRef(false);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const returnTo = document.activeElement as HTMLElement | null;
    // First field if there is one, else the sheet itself.
    const first = panelRef.current?.querySelector<HTMLElement>("input, textarea, [data-autofocus]");
    (first ?? panelRef.current)?.focus();

    const onKey = (e: KeyboardEvent) => {
      // A menu inside the dialog (AdminSelect) claims Escape first.
      if (e.key === "Escape" && !e.defaultPrevented) onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      returnTo?.focus?.();
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  const root = document.querySelector(".admin-theme") ?? document.body;
  return createPortal(
    <div className="fixed inset-0 z-[70] overflow-y-auto">
      <div aria-hidden="true" className="admin-overlay-in fixed inset-0 bg-(--admin-overlay)" />
      <div
        className="relative flex min-h-full items-center justify-center p-4"
        onPointerDown={(e) => {
          downOnScrim.current = e.target === e.currentTarget;
        }}
        onClick={(e) => {
          if (downOnScrim.current && e.target === e.currentTarget) onClose();
        }}
      >
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={description ? descId : undefined}
          tabIndex={-1}
          className={cn(
            "admin-float admin-pop-in relative w-full rounded-[20px] shadow-(--admin-float-shadow) outline-none",
            size === "md" ? "max-w-[480px]" : "max-w-[420px]"
          )}
        >
          <div className="flex items-start gap-3.5 px-6 pt-6 nest-r-20 nest-p-6">
            {media}
            {!media && Icon && (
              <span
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px]",
                  tone === "danger" ? "bg-danger-tint text-danger shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-danger)_18%,transparent)]" : "admin-tile text-heading"
                )}
              >
                <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
            )}
            <div className="min-w-0 flex-1 pt-0.5">
              <h2 id={titleId} className="vs-title text-[22px] leading-[1.05] text-heading">
                {title}
              </h2>
              {description && (
                <p id={descId} className="mt-1.5 text-[14px] leading-5 text-subtle">
                  {description}
                </p>
              )}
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
          {children}
        </div>
      </div>
    </div>,
    root
  );
}

export function AdminDialogBody({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex flex-col gap-4 px-6 pb-6 pt-5", className)}>{children}</div>;
}

/** The action row: a quiet well along the bottom, actions on the right. */
export function AdminDialogFooter({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-2 rounded-b-[20px] border-t border-hairline bg-(--admin-fill) px-6 py-4 nest-r-20 nest-p-6">
      {note && <p className="mr-auto text-[12px] text-subtle">{note}</p>}
      {children}
    </div>
  );
}

/** A yes/no question, in the dialog's language. Drop-in for ConfirmDialog. */
export function AdminConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  danger = false,
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}) {
  return (
    <AdminDialog open={isOpen} onClose={onClose} title={title} description={description}>
      <div className="grid grid-cols-2 gap-2 px-6 pb-6 pt-7">
        <button type="button" onClick={onClose} className="vs-btn-glass h-11 rounded-[12px]! px-4 text-sm">
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className={cn("vs-btn h-11 rounded-[12px]! px-4 text-sm", danger && "vs-btn-danger")}
        >
          {confirmLabel}
        </button>
      </div>
    </AdminDialog>
  );
}
