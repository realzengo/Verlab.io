"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import type { LucideIcon } from "lucide-react";
import { AlertTriangle, Trash2, X } from "lucide-react";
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
  icon?: LucideIcon;
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  danger = false,
  icon: Icon = AlertTriangle,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 vs-scrim" onClick={onClose}>
      <div
        className="vs-pop vs-pop-in relative w-full max-w-sm rounded-3xl p-6 text-center"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-(--vs-fill-hover) text-heading transition-colors hover:bg-(--vs-line)"
        >
          <X className="h-4 w-4" />
        </button>

        <div
          className={cn(
            "mx-auto mt-2 flex h-14 w-14 items-center justify-center rounded-2xl",
            danger ? "bg-danger" : "vs-btn rounded-2xl!"
          )}
        >
          <Icon className="h-6 w-6 text-white" />
        </div>

        <h2 className="mt-4 text-xl font-semibold tracking-[-0.02em] text-heading">{title}</h2>
        <p className="mt-2 text-sm leading-5 text-subtle">{description}</p>

        <div className="mt-6 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="vs-btn-glass h-11 flex-1 rounded-xl px-4 text-sm"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={cn(
              "h-11 flex-1 rounded-[12px] px-4 text-sm font-semibold text-white",
              danger ? "flex items-center justify-center gap-1.5 bg-[#e5264b] transition-colors hover:bg-[#cf1f41]" : "vs-btn"
            )}
          >
            {danger && <Trash2 className="h-4 w-4" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
