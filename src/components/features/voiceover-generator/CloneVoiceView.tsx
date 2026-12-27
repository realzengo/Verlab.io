"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, Check, ChevronDown, FileAudio, Loader2, Mic, Upload, X } from "lucide-react";
import { formatClock, VoiceRecorder } from "@/components/features/voiceover-generator/VoiceRecorder";
import type { ProcessedRecording } from "@/lib/client/voice-recording";
import { getVoiceCloneCost } from "@/lib/config/pricing";
import {
  CLONE_CONSENT_TEXT,
  CLONE_DEFAULT_LANGUAGE,
  CLONE_DEFAULT_PREVIEW_TEXT,
  CLONE_LANGUAGES,
  CLONE_PREVIEW_TEXT_MAX,
  CLONE_SAMPLE_EXTENSIONS,
  CLONE_SAMPLE_MAX_BYTES,
  CLONE_SAMPLE_MAX_SECONDS,
  CLONE_SAMPLE_MIN_SECONDS,
  CLONE_SAMPLE_TYPES,
  type CloneGender,
  type CloneLanguage,
  type VoiceCloneSummary,
} from "@/lib/config/voices";
import { Switch } from "@/components/ui/Switch";
import { createClient as createBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { isValidName, NAME_MAX } from "@/lib/validation";

const CLONE_COST = getVoiceCloneCost();
const SAMPLE_BUCKET = "voice-clone-uploads";
const ACCEPT = ".wav,.mp3,.mpeg,.mpga,.m4a,audio/wav,audio/x-wav,audio/mpeg,audio/mp4,audio/x-m4a";

type Stage = "idle" | "uploading" | "cloning";
type SampleSource = "record" | "upload";

interface Sample {
  file: File;
  durationSeconds: number | null;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isAcceptedFile(file: File): boolean {
  if (CLONE_SAMPLE_TYPES[file.type.toLowerCase()]) return true;
  const ext = file.name.split(".").pop()?.toLowerCase();
  return Boolean(ext && CLONE_SAMPLE_EXTENSIONS[ext]);
}

// The browser's own decoder reads the length from the file's header. Null
// when it can't (an M4A some browsers won't open) -- the server and MiniMax
// still enforce the limits, so the form just doesn't pre-check it then.
function readAudioDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    const done = (value: number | null) => {
      URL.revokeObjectURL(url);
      resolve(value);
    };
    const timer = setTimeout(() => done(null), 8000);
    audio.preload = "metadata";
    audio.onloadedmetadata = () => {
      clearTimeout(timer);
      done(Number.isFinite(audio.duration) ? audio.duration : null);
    };
    audio.onerror = () => {
      clearTimeout(timer);
      done(null);
    };
    audio.src = url;
  });
}

const LABEL = "block text-sm font-medium text-heading";
const FIELD = "vs-input w-full px-4 text-[15px] disabled:opacity-60";

/**
 * The clone form's state and its request. Kept by the voice picker, not by
 * the view, so going back to the list and returning keeps what was filled in.
 */
export function useCloneVoiceForm({ onCreated, onDone }: { onCreated: (voiceClone: VoiceCloneSummary) => void; onDone: () => void }) {
  const [name, setName] = useState("");
  const [sampleSource, setSampleSource] = useState<SampleSource>("record");
  const [recording, setRecording] = useState<ProcessedRecording | null>(null);
  const [recorderBusy, setRecorderBusy] = useState(false);
  const [sample, setSample] = useState<Sample | null>(null);
  const [sampleError, setSampleError] = useState<string | null>(null);
  const [isReadingSample, setIsReadingSample] = useState(false);
  const [language, setLanguage] = useState<CloneLanguage>(CLONE_DEFAULT_LANGUAGE);
  const [gender, setGender] = useState<CloneGender>("male");
  const [previewText, setPreviewText] = useState(CLONE_DEFAULT_PREVIEW_TEXT);
  const [noiseReduction, setNoiseReduction] = useState(true);
  const [consent, setConsent] = useState(false);
  const [stage, setStage] = useState<Stage>("idle");
  const [error, setError] = useState<string | null>(null);

  const isWorking = stage !== "idle";

  function reset() {
    setName("");
    setRecording(null);
    setSample(null);
    setSampleError(null);
    setLanguage(CLONE_DEFAULT_LANGUAGE);
    setGender("male");
    setPreviewText(CLONE_DEFAULT_PREVIEW_TEXT);
    setNoiseReduction(true);
    setConsent(false);
    setError(null);
  }

  async function handleFile(file: File | undefined) {
    setSampleError(null);
    setSample(null);
    if (!file) return;
    if (!isAcceptedFile(file)) {
      setSampleError("Choose a WAV, MP3, MPEG, or M4A file.");
      return;
    }
    if (file.size > CLONE_SAMPLE_MAX_BYTES) {
      setSampleError(`That file is ${formatFileSize(file.size)}. Samples must be under 20MB.`);
      return;
    }
    setIsReadingSample(true);
    const durationSeconds = await readAudioDuration(file);
    setIsReadingSample(false);
    if (durationSeconds !== null && durationSeconds < CLONE_SAMPLE_MIN_SECONDS) {
      setSampleError(`That sample is ${Math.round(durationSeconds)} seconds long. It needs at least ${CLONE_SAMPLE_MIN_SECONDS}.`);
      return;
    }
    if (durationSeconds !== null && durationSeconds > CLONE_SAMPLE_MAX_SECONDS + 1) {
      setSampleError(`That sample is ${formatClock(durationSeconds)} long. Keep it under 5 minutes.`);
      return;
    }
    setSample({ file, durationSeconds });
  }

  const trimmedName = name.trim();
  const trimmedPreview = previewText.trim();
  const activeSample: Sample | null = sampleSource === "record" ? recording && { file: recording.file, durationSeconds: recording.durationSeconds } : sample;
  const canSubmit =
    !isWorking && !isReadingSample && !recorderBusy && isValidName(trimmedName) && activeSample !== null && trimmedPreview.length > 0 && consent;

  async function handleSubmit() {
    if (!canSubmit || !activeSample) return;
    setError(null);
    try {
      setStage("uploading");
      const prep = await fetch("/api/voice-clones/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName: activeSample.file.name, contentType: activeSample.file.type, size: activeSample.file.size }),
      });
      const prepData = await prep.json().catch(() => null);
      if (!prep.ok) throw new Error(prepData?.error ?? "Could not start the upload.");

      const { path, token, contentType } = prepData as { path: string; token: string; contentType: string };
      const { error: uploadError } = await createBrowserClient().storage.from(SAMPLE_BUCKET).uploadToSignedUrl(path, token, activeSample.file, { contentType });
      if (uploadError) throw new Error("Uploading your sample failed. Check your connection and try again.");

      setStage("cloning");
      const response = await fetch("/api/voice-clones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          uploadPath: path,
          source: sampleSource === "record" ? "recording" : "upload",
          language,
          gender,
          previewText: trimmedPreview,
          noiseReduction,
          consent: true,
        }),
        signal: AbortSignal.timeout(200_000),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.voiceClone) {
        throw new Error(response.status === 402 ? `You need ${CLONE_COST} credits to clone a voice.` : (data?.error ?? "We couldn't clone that voice. Please try again."));
      }

      onCreated(data.voiceClone as VoiceCloneSummary);
      reset();
      onDone();
    } catch (err) {
      setError(err instanceof Error && err.name !== "TimeoutError" ? err.message : "Cloning is taking longer than expected. Check the Cloned tab in a minute.");
    } finally {
      setStage("idle");
    }
  }

  return {
    name, setName, sampleSource, setSampleSource, recording, setRecording, recorderBusy, setRecorderBusy, sample, sampleError, isReadingSample,
    language, setLanguage, gender, setGender, previewText, setPreviewText, noiseReduction, setNoiseReduction, consent, setConsent,
    stage, error, isWorking, canSubmit, handleFile, handleSubmit,
  };
}

export type CloneVoiceForm = ReturnType<typeof useCloneVoiceForm>;

function SelectField({ id, label, value, onChange, disabled, children }: { id: string; label: string; value: string; onChange: (value: string) => void; disabled: boolean; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <div className="relative mt-2">
        <select id={id} value={value} onChange={(event) => onChange(event.target.value)} disabled={disabled} className={cn(FIELD, "h-12 cursor-pointer appearance-none truncate pr-10")}>
          {children}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
      </div>
    </div>
  );
}

/** Cloning a voice, as a second page inside the voice picker's own window. */
export function CloneVoiceView({ form, titleId, onBack, onClose }: { form: CloneVoiceForm; titleId: string; onBack: () => void; onClose: () => void }) {
  const {
    name, setName, sampleSource, setSampleSource, recording, setRecording, recorderBusy, setRecorderBusy, sample, sampleError, isReadingSample,
    language, setLanguage, gender, setGender, previewText, setPreviewText, noiseReduction, setNoiseReduction, consent, setConsent,
    stage, error, isWorking, canSubmit, handleFile, handleSubmit,
  } = form;
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const ids = useId();

  // The button that opened this page is gone, so the keyboard starts at the title.
  useEffect(() => titleRef.current?.focus({ preventScroll: true }), []);

  return (
    <div className="vs-view-next flex min-h-0 flex-1 flex-col">
      <div className="flex items-start justify-between gap-3 px-5 pt-6 sm:px-7 sm:pt-7">
        <div className="flex min-w-0 items-start gap-3 sm:gap-4">
          <button
            type="button"
            onClick={onBack}
            disabled={isWorking}
            aria-label="Back to voices"
            title="Back to voices"
            className="vs-edge flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-heading outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <h2 ref={titleRef} tabIndex={-1} id={titleId} className="vs-title outline-none text-[28px] leading-none text-heading sm:text-[34px]">
              Clone a voice
            </h2>
            <p className="mt-2 text-[15px] text-subtle">Create a reusable cloned voice.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={isWorking}
          aria-label="Close"
          className="vs-edge flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-heading disabled:cursor-not-allowed disabled:opacity-40"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* One scroll on phones; two columns with a fixed foot on wide screens. */}
      <div className="mt-5 min-h-0 flex-1 overflow-y-auto [scrollbar-width:thin] lg:flex lg:flex-col lg:overflow-hidden">
        <div className="grid gap-6 px-5 pb-6 sm:px-7 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-7">
          <section aria-labelledby={`${ids}-sample-label`} className="flex min-h-0 min-w-0 flex-col">
            <div className="flex h-10 shrink-0 items-center justify-between gap-3">
              <span id={`${ids}-sample-label`} className={cn(LABEL, "whitespace-nowrap")}>
                Audio sample
              </span>
              <div role="radiogroup" aria-labelledby={`${ids}-sample-label`} className="flex gap-1">
                {(
                  [
                    { value: "record", label: "Record", Icon: Mic },
                    { value: "upload", label: "Upload", Icon: Upload },
                  ] as const
                ).map(({ value, label, Icon }) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={sampleSource === value}
                    onClick={() => setSampleSource(value)}
                    disabled={isWorking || recorderBusy}
                    className={cn(
                      "inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[10px] px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed",
                      sampleSource === value ? "bg-(--vs-grey) text-heading dark:bg-white/[0.1]" : "text-subtle hover:text-heading disabled:hover:text-subtle"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-2 flex min-h-[340px] flex-1 flex-col lg:min-h-0">
              {sampleSource === "record" ? (
                <VoiceRecorder
                  value={recording}
                  onChange={setRecording}
                  onBusyChange={setRecorderBusy}
                  onUseUpload={() => setSampleSource("upload")}
                  disabled={isWorking}
                  language={language}
                />
              ) : (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={ACCEPT}
                    className="hidden"
                    aria-labelledby={`${ids}-sample-label`}
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      if (file) void handleFile(file);
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(event) => {
                      event.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(event) => {
                      event.preventDefault();
                      setIsDragging(false);
                      const file = event.dataTransfer.files[0];
                      if (file) void handleFile(file);
                    }}
                    disabled={isWorking}
                    className={cn(
                      "flex min-h-0 w-full flex-1 cursor-pointer flex-col items-center justify-center rounded-[18px] bg-(--vs-grey) p-6 text-center outline-none transition-[background-color,box-shadow] hover:bg-(--vs-grey-hover) focus-visible:shadow-[inset_0_0_0_1.5px_var(--vs-brand)] disabled:cursor-not-allowed dark:bg-white/[0.05] dark:hover:bg-white/[0.08]",
                      isDragging && "shadow-[inset_0_0_0_1.5px_var(--vs-brand)]",
                      sampleError && !isDragging && "shadow-[inset_0_0_0_1.5px_var(--color-danger)]"
                    )}
                  >
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-(--vs-panel) text-heading dark:bg-white/[0.08]">
                      {isReadingSample ? <Loader2 className="h-5 w-5 animate-spin" /> : sample ? <FileAudio className="h-5 w-5" /> : <Upload className="h-5 w-5" />}
                    </span>
                    <span className="mt-4 block max-w-full truncate text-base font-semibold text-heading">
                      {isReadingSample ? "Reading file…" : sample ? sample.file.name : "Choose a file or drop it here"}
                    </span>
                    <span className="mt-1 block text-sm tabular-nums text-subtle">
                      {sample
                        ? [sample.durationSeconds !== null && formatClock(sample.durationSeconds), formatFileSize(sample.file.size), "Click to replace"].filter(Boolean).join(" · ")
                        : "WAV, MP3, MPEG or M4A"}
                    </span>
                  </button>
                  <p className={cn("mt-2.5 min-h-5 shrink-0 text-[13px]", sampleError ? "font-medium text-danger" : "text-subtle")} role={sampleError ? "alert" : undefined}>
                    {sampleError ?? "10 seconds to 5 minutes, maximum 20MB."}
                  </p>
                </>
              )}
            </div>
          </section>

          <section aria-label="Voice details" className="-mx-1 flex min-h-0 min-w-0 flex-col gap-5 px-1 [scrollbar-width:thin] lg:overflow-y-auto lg:pt-2.5">
            <div>
              <label htmlFor={`${ids}-name`} className={LABEL}>
                Voice name
              </label>
              <input
                id={`${ids}-name`}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="My voice"
                maxLength={NAME_MAX}
                disabled={isWorking}
                className={cn(FIELD, "mt-2 h-12")}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <SelectField id={`${ids}-language`} label="Language" value={language} onChange={(value) => setLanguage(value as CloneLanguage)} disabled={isWorking}>
                {CLONE_LANGUAGES.map((option) => (
                  <option key={option} value={option}>
                    {option === "Automatic" ? "Detect automatically" : option}
                  </option>
                ))}
              </SelectField>
              <SelectField id={`${ids}-gender`} label="Gender" value={gender} onChange={(value) => setGender(value as CloneGender)} disabled={isWorking}>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </SelectField>
            </div>

            <div className="flex flex-col lg:min-h-[130px] lg:flex-1">
              <div className="flex items-baseline justify-between gap-3">
                <label htmlFor={`${ids}-preview`} className={LABEL}>
                  Preview text
                </label>
                <span className="text-[13px] tabular-nums text-subtle">
                  {previewText.length} / {CLONE_PREVIEW_TEXT_MAX}
                </span>
              </div>
              <textarea
                id={`${ids}-preview`}
                value={previewText}
                onChange={(event) => setPreviewText(event.target.value.slice(0, CLONE_PREVIEW_TEXT_MAX))}
                rows={3}
                maxLength={CLONE_PREVIEW_TEXT_MAX}
                disabled={isWorking}
                className={cn(FIELD, "mt-2 block resize-none py-3 lg:min-h-0 lg:flex-1 leading-relaxed")}
              />
            </div>

            <div className="flex min-h-14 shrink-0 items-center justify-between gap-4 rounded-[14px] bg-(--vs-grey) px-4 py-3 dark:bg-white/[0.05]">
              <span className="text-[15px] leading-snug text-heading">Reduce background noise</span>
              <Switch size="sm" checked={noiseReduction} onCheckedChange={setNoiseReduction} disabled={isWorking} label="Reduce background noise in the sample" />
            </div>
          </section>
        </div>

        <div className="shrink-0 border-t border-(--vs-line-soft) px-5 pb-5 pt-4 sm:px-7">
          {error && (
            <p className="mb-3 rounded-xl bg-danger-tint px-4 py-2.5 text-sm font-medium text-danger" role="alert">
              {error}
            </p>
          )}
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <label className="group/consent flex cursor-pointer items-start gap-3 text-[15px] leading-snug text-heading lg:items-center">
              <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} disabled={isWorking} className="peer sr-only" />
              <span
                aria-hidden
                className={cn(
                  "flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-[7px] transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-primary/50",
                  consent ? "bg-(--vs-brand) text-white" : "bg-(--vs-grey-hover) text-transparent group-hover/consent:bg-(--vs-line) dark:bg-white/[0.12]"
                )}
              >
                <Check className="h-3.5 w-3.5" strokeWidth={3} />
              </span>
              {CLONE_CONSENT_TEXT}
            </label>
            <button
              type="button"
              onClick={() => void handleSubmit()}
              disabled={!canSubmit}
              className="vs-generate flex h-12 w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl px-6 text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:cursor-not-allowed lg:w-auto lg:min-w-[260px]"
            >
              {isWorking && <Loader2 className="h-4 w-4 animate-spin" />}
              {stage === "uploading"
                ? "Uploading sample…"
                : stage === "cloning"
                  ? "Cloning voice… this can take a minute"
                  : `Clone voice · ${CLONE_COST.toLocaleString()} credits`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
