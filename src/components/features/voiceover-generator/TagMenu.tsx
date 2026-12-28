"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { VoiceTag } from "./VoiceTag";

export const TAGS: { name: string; does: string }[] = [
  { name: "excited", does: "Bright and fast" },
  { name: "whispers", does: "Close and quiet" },
  { name: "laughs", does: "A real laugh" },
  { name: "sighs", does: "Lets a breath go" },
  { name: "angry", does: "Hard and tense" },
  { name: "sarcastic", does: "Means the opposite" },
  { name: "curious", does: "Wants to know" },
  { name: "sad", does: "Low and heavy" },
  { name: "shouts", does: "At full volume" },
  { name: "mischievously", does: "Up to something" },
  { name: "nervous", does: "Unsure, uneven" },
  { name: "crying", does: "Through tears" },
];

const WIDTH = 288;
const HEIGHT = 316;

/** The list that opens under a "[" while a tag is being typed. The text field
 * keeps the focus and the keyboard; this only shows and takes clicks. */
export function TagMenu({
  id,
  tags,
  active,
  anchor,
  note,
  onHover,
  onPick,
}: {
  id: string;
  tags: typeof TAGS;
  active: number;
  /** Where the tag starts, in window coordinates. */
  anchor: { left: number; top: number; bottom: number };
  /** Set when the chosen voice model doesn't act on tags. */
  note?: string;
  onHover: (index: number) => void;
  onPick: (name: string) => void;
}) {
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const above = anchor.bottom + HEIGHT > window.innerHeight && anchor.top > HEIGHT;
  return createPortal(
    <div
      className="vs-pop vs-pop-in fixed z-[200] overflow-hidden rounded-[18px]"
      style={{
        width: WIDTH,
        left: Math.max(12, Math.min(anchor.left - 14, window.innerWidth - WIDTH - 12)),
        ...(above ? { bottom: window.innerHeight - anchor.top + 8 } : { top: anchor.bottom + 8 }),
      }}
      // Keeps the caret in the script.
      onMouseDown={(event) => event.preventDefault()}
    >
      <div ref={list} id={id} role="listbox" aria-label="Voice tags" className="max-h-[256px] overflow-y-auto overscroll-contain p-1.5 [scrollbar-width:thin]">
        {tags.map((tag, index) => (
          <div
            key={tag.name}
            id={`${id}-${index}`}
            role="option"
            aria-selected={index === active}
            onPointerMove={() => index !== active && onHover(index)}
            onClick={() => onPick(tag.name)}
            className={cn("flex h-10 cursor-pointer items-center justify-between gap-3 rounded-[12px] pl-3 pr-3 text-[14px]", index === active && "bg-(--vs-fill-hover)")}
          >
            <VoiceTag>{`[${tag.name}]`}</VoiceTag>
            <span className="truncate text-[12.5px] text-subtle">{tag.does}</span>
          </div>
        ))}
      </div>
      <p className="border-t border-(--vs-line-soft) px-4 py-2.5 text-[12px] leading-4 text-subtle">
        {note ?? "Or type any feeling and close it with ]"}
      </p>
    </div>,
    document.body
  );
}
