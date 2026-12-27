"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  /** The very thing the question is about: a picture or a video, filling the top of the dialog. */
  media?: ReactNode;
}

/** A yes/no question. Shows what is about to go, when there is something to show. */
export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  danger = false,
  media,
}: ConfirmDialogProps) {
  const id = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!isOpen) return;
    const returnTo = document.activeElement as HTMLElement | null;
    // The window itself, so no button opens with a ring round it and Enter never deletes.
    panelRef.current?.focus({ preventScroll: true });
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
      if (event.key !== "Tab") return;
      const buttons = [...(panelRef.current?.querySelectorAll<HTMLElement>("button") ?? [])];
      const edge = event.shiftKey ? buttons[0] : buttons[buttons.length - 1];
      if (document.activeElement !== edge && document.activeElement !== panelRef.current) return;
      event.preventDefault();
      (event.shiftKey ? buttons[buttons.length - 1] : buttons[0])?.focus();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      returnTo?.focus?.({ preventScroll: true });
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return createPortal(
    <div className="vs-scrim fixed inset-0 z-[70] flex items-center justify-center p-4" onClick={onClose}>
      <div
        ref={panelRef}
        tabIndex={-1}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-text`}
        className="vs-modal relative w-full max-w-[420px] p-2 outline-none"
        onClick={(event) => event.stopPropagation()}
      >
        {media && <div className="relative h-[220px] overflow-hidden rounded-[18px] bg-[#0e0f12] [&>*]:absolute [&>*]:inset-0 [&>*]:h-full [&>*]:w-full [&>*]:object-cover [&>*]:object-[50%_22%]">{media}</div>}

        <div className={cn("px-4 pb-4", media ? "pt-5" : "pt-5 sm:pt-6")}>
          <h2 id={`${id}-title`} className={cn("vs-title text-balance text-[28px] leading-none text-heading sm:text-[32px]", !media && "pr-12")}>
            {title}
          </h2>
          <p id={`${id}-text`} className="mt-3 break-words text-[15px] leading-[22px] text-subtle">
            {description}
          </p>

          <div className="mt-7 grid grid-cols-2 gap-2">
            <button type="button" onClick={onClose} className="vs-btn-glass h-12 rounded-[14px]! px-4 text-[15px]">
              {cancelLabel}
            </button>
            <button
              type="button"
              onClick={() => {
                onConfirm();
                onClose();
              }}
              className={cn("vs-btn h-12 rounded-[14px]! px-4 text-[15px]", danger && "vs-btn-danger")}
            >
              {confirmLabel}
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className={cn(
            "absolute! right-5 top-5 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary",
            media ? "vs-plate text-white transition-colors hover:bg-black" : "vs-edge text-heading"
          )}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>,
    document.body
  );
}
