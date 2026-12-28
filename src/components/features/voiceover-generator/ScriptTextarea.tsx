"use client";

import { useCallback, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type KeyboardEvent, type Ref } from "react";
import { cn } from "@/lib/utils";
import { TAGS, TagMenu } from "./TagMenu";
import { TaggedText, VoiceTag } from "./VoiceTag";

/** Where the tag being typed at the caret starts, or -1. */
function openTagStart(text: string, caret: number): number {
  const typed = /\[[^\][\n]{0,30}$/.exec(text.slice(0, caret));
  // Inside a tag that is already closed: it is being edited, not started.
  if (!typed || /^[^\][\n]{0,200}\]/.test(text.slice(caret))) return -1;
  return typed.index;
}

/**
 * The script editor. When `highlightTags` is on, a styled copy of the text
 * is drawn behind a transparent-text textarea so [audio tags] show up as
 * chips while typing, selection and the caret stay native.
 */
export function ScriptTextarea({
  value,
  onChange,
  highlightTags,
  tagNote,
  placeholder,
  maxLength,
  className,
  paddingClassName,
  onSubmit,
  textareaRef,
}: {
  value: string;
  onChange: (value: string) => void;
  highlightTags: boolean;
  /** Shown under the tag list, e.g. when the model doesn't act on tags. */
  tagNote?: string;
  placeholder?: string;
  maxLength?: number;
  /** Sizing/margins for the editor box, e.g. "mt-2 min-h-[300px] flex-1". */
  className?: string;
  /** Text inset, shared by the textarea and the highlight layer so they line up. */
  paddingClassName: string;
  /** Called on ⌘/Ctrl+Enter. */
  onSubmit?: () => void;
  textareaRef?: Ref<HTMLTextAreaElement>;
}) {
  const menuId = useId();
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  useImperativeHandle(textareaRef, () => fieldRef.current as HTMLTextAreaElement);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const openRef = useRef<HTMLSpanElement>(null);
  /** The caret, or -1 when nothing should be suggested (blurred, selecting, Escape). */
  const [caret, setCaret] = useState(-1);
  const [picked, setPicked] = useState({ query: "", index: 0 });
  const [anchor, setAnchor] = useState<{ left: number; top: number; bottom: number } | null>(null);

  const start = highlightTags && caret >= 0 ? openTagStart(value, caret) : -1;
  const query = start >= 0 ? value.slice(start + 1, caret).toLowerCase() : "";
  const tags = start >= 0 ? TAGS.filter((tag) => tag.name.startsWith(query.trim())) : [];
  const active = picked.query === query ? Math.min(picked.index, tags.length - 1) : 0;
  const menuOpen = tags.length > 0 && anchor !== null;

  const place = useCallback(() => {
    const box = openRef.current?.getBoundingClientRect();
    setAnchor(box ? { left: box.left, top: box.top, bottom: box.bottom } : null);
  }, []);
  useLayoutEffect(place, [place, start, value]);
  useEffect(() => {
    if (start < 0) return;
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [place, start]);

  const readCaret = () => {
    const field = fieldRef.current;
    if (field) setCaret(field.selectionStart === field.selectionEnd ? field.selectionStart : -1);
  };

  const pick = (name: string) => {
    const field = fieldRef.current;
    if (!field || start < 0) return;
    field.focus();
    field.setSelectionRange(start, caret);
    // Typed in for the user, so ⌘Z takes it back like anything else.
    document.execCommand("insertText", false, `[${name}]${/^\s/.test(value.slice(caret)) ? "" : " "}`);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      if (!onSubmit) return;
      event.preventDefault();
      setCaret(-1);
      onSubmit();
      return;
    }
    if (!menuOpen || event.nativeEvent.isComposing) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const step = event.key === "ArrowDown" ? 1 : -1;
      setPicked({ query, index: (active + step + tags.length) % tags.length });
    } else if (event.key === "Enter" || (event.key === "Tab" && !event.shiftKey)) pick(tags[active].name);
    else if (event.key === "Escape") setCaret(-1);
    else return;
    event.preventDefault();
    event.stopPropagation();
  };

  const shared = cn(
    "h-full w-full whitespace-pre-wrap break-words text-[15px] font-normal leading-7 [scrollbar-gutter:stable]",
    highlightTags && "vt-font",
    paddingClassName
  );

  return (
    <div className={cn("relative flex", className)}>
      {highlightTags && (
        <div ref={backdropRef} aria-hidden className={cn(shared, "pointer-events-none absolute inset-0 overflow-hidden text-body")}>
          {start >= 0 ? (
            <>
              <TaggedText text={value.slice(0, start)} />
              <span ref={openRef}>
                <VoiceTag open>{value.slice(start, caret)}</VoiceTag>
              </span>
              <TaggedText text={value.slice(caret)} />
            </>
          ) : (
            <TaggedText text={value} />
          )}
          {/* Keeps a trailing newline's empty last line the same height as the textarea's. */}
          {"\n"}
        </div>
      )}
      <textarea
        ref={fieldRef}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
          readCaret();
        }}
        onSelect={readCaret}
        onBlur={() => setCaret(-1)}
        onKeyDown={onKeyDown}
        onScroll={(event) => {
          if (backdropRef.current) backdropRef.current.scrollTop = event.currentTarget.scrollTop;
        }}
        // The checker underlines tags in red, and it can't be told to skip them.
        spellCheck={!(highlightTags && value.includes("["))}
        aria-autocomplete={highlightTags ? "list" : undefined}
        aria-controls={menuOpen ? menuId : undefined}
        aria-activedescendant={menuOpen ? `${menuId}-${active}` : undefined}
        placeholder={placeholder}
        maxLength={maxLength}
        className={cn(
          shared,
          "relative flex-1 resize-none overflow-y-auto bg-transparent outline-none placeholder:font-normal placeholder:text-[#9AA0AB] dark:placeholder:text-zinc-500",
          highlightTags ? "text-transparent caret-heading selection:bg-primary/25" : "text-body"
        )}
      />
      {menuOpen && (
        <TagMenu id={menuId} tags={tags} active={active} anchor={anchor} note={tagNote} onHover={(index) => setPicked({ query, index })} onPick={pick} />
      )}
    </div>
  );
}

/** One line of a finished script, with the same chips. */
export function ScriptLine({ value, onChange, disabled, label }: { value: string; onChange: (value: string) => void; disabled?: boolean; label: string }) {
  const backdropRef = useRef<HTMLSpanElement>(null);
  const tagged = value.includes("[");
  return (
    <span className={cn("relative min-w-0 flex-1 rounded-[10px] transition-colors focus-within:bg-(--vs-panel)", disabled && "opacity-60")}>
      {tagged && (
        <span className="pointer-events-none absolute inset-0 flex items-center px-2" aria-hidden>
          <span ref={backdropRef} className="vt-font block w-full overflow-hidden whitespace-pre py-1 text-[15px] leading-7 text-heading">
            <TaggedText text={value} />
          </span>
        </span>
      )}
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onScroll={(event) => {
          if (backdropRef.current) backdropRef.current.scrollLeft = event.currentTarget.scrollLeft;
        }}
        disabled={disabled}
        spellCheck={!tagged}
        aria-label={label}
        className={cn("relative w-full bg-transparent px-2 py-2 text-[15px] outline-none", tagged ? "vt-font text-transparent caret-heading selection:bg-primary/25" : "truncate text-heading")}
      />
    </span>
  );
}
