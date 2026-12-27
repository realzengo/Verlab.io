import type { ReactNode } from "react";
import { Skeleton, SkeletonLine } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";

// Route-level loading screens for the tool pages. Each one mirrors its
// page's real wrappers and panel shapes so the content swaps in without the
// layout jumping -- if a tool's layout changes, update its skeleton too.

/** The white card a tool's one field sits in. */
const COMPOSER = "relative w-full rounded-[24px] bg-(--vs-panel) shadow-[inset_0_0_0_1px_var(--vs-line-soft)]";

/** studio/ToolStage while it loads: the quiet line, the wordmark, the text. */
function StageSkeleton({ lead = true, title, text, children }: { /** A line above the wordmark. */ lead?: boolean; /** The wordmark's size. */ title: string; /** One width per line of text. */ text?: string[]; children: ReactNode }) {
  return (
    <section className="flex flex-col items-center pb-6 pt-10 sm:pt-14">
      <SkeletonLine line="h-8" className="w-48" />
      <div className="mt-4 flex w-full flex-col items-center">
        {lead && <Skeleton className="mb-4 h-[22px] w-40 rounded-[8px] sm:mb-5 sm:h-[30px] sm:w-56" />}
        <Skeleton className={cn("max-w-full rounded-[14px] sm:rounded-[22px]", title)} />
      </div>
      {text && (
        <div className="mt-6 flex w-full flex-col items-center">
          {text.map((width) => (
            <SkeletonLine key={width} line="h-6" className={width} />
          ))}
        </div>
      )}
      <div className="mt-8 w-full max-w-[760px]">{children}</div>
    </section>
  );
}

/** One field and its button on a single row. */
function LinkFieldSkeleton({ className, button }: { className?: string; button: string }) {
  return (
    <div className={cn(COMPOSER, "p-2.5", className)}>
      <div className="flex h-full items-center gap-3 pl-2.5">
        <Skeleton className="h-5 w-5 rounded-[6px]" />
        <SkeletonLine className="w-32" />
        <Skeleton className={cn("ml-auto h-12 shrink-0 rounded-[14px]", button)} />
      </div>
    </div>
  );
}

/** "Recent bends", "History", "Your videos": a section's big title. */
function SectionTitleSkeleton({ className }: { className?: string }) {
  return <Skeleton className={cn("h-[26px] rounded-[8px] sm:h-8 sm:rounded-[10px]", className)} />;
}

export function BendSkeleton() {
  return (
    <div role="status" aria-label="Loading">
      <StageSkeleton lead={false} title="h-[60px] w-[336px] sm:h-[152px] sm:w-[900px]" text={["w-80", "w-72"]}>
        <LinkFieldSkeleton className="h-[68px] sm:h-[76px]" button="w-[104px] sm:w-32" />
        <div className="mt-4 h-8" />
      </StageSkeleton>

      <div className="mt-12">
        <div className="flex items-end justify-between">
          <SectionTitleSkeleton className="w-44 sm:w-[214px]" />
          <SkeletonLine className="w-12" />
        </div>
        <div className="mt-5 grid grid-cols-1 gap-2.5 md:grid-cols-2 md:gap-3 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex h-[90px] items-center gap-3.5 rounded-[14px] bg-(--vs-fill) px-3.5">
              <Skeleton className="h-14 w-14 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1">
                <SkeletonLine className="w-36" />
                <SkeletonLine className="h-2.5 w-28" />
                <SkeletonLine className="h-2.5 w-24" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ImageGeneratorSkeleton() {
  return (
    <div role="status" aria-label="Loading">
      <div className="relative w-full pt-4 pb-20 md:pt-0 md:pb-56">
        {/* Phones: the switch, then the settings one under the other */}
        <div className="md:hidden">
          <h1 className="vs-title text-3xl text-heading">AI Image Generator</h1>
          <p className="mt-1 text-sm text-subtle">Generate stunning images by AI.</p>
          <div className="mt-6 flex h-11 rounded-xl bg-(--vs-fill) p-1">
            <div className="h-full w-1/2 rounded-[9px] bg-white dark:bg-white/12" />
          </div>
          <div className="mt-6 flex flex-col gap-4">
            {["h-[140px]", "h-[106px]", "h-[62px]"].map((height) => (
              <div key={height} className="rounded-[20px] p-5 shadow-[inset_0_0_0_1px_var(--vs-line-soft)]">
                <SkeletonLine line="h-4" className="w-24" />
                <Skeleton className={cn("mt-3 w-full rounded-[13px]", height)} />
              </div>
            ))}
          </div>
        </div>

        {/* Desktop: the wall of pictures, the composer floating over it */}
        <div className="hidden pt-3 md:block">
          <div className="flex h-9 items-center justify-between">
            <h1 className="vs-title text-3xl text-heading">AI Image Generator</h1>
            <Skeleton className="h-9 w-9 rounded-[10px]" />
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 lg:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} className={cn("aspect-[9/16] w-full rounded-[16px]", i % 4 === 3 && "hidden lg:block")} />
            ))}
          </div>
        </div>
      </div>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 hidden px-5 pb-6 md:block">
        <div className="mx-auto flex h-28 w-full max-w-[920px] gap-3 rounded-[24px] bg-(--vs-panel) p-3 shadow-(--vs-pop)">
          <div className="flex min-w-0 flex-1 flex-col justify-between">
            <SkeletonLine line="h-9" className="ml-2 w-64" />
            <div className="flex gap-1.5 overflow-hidden">
              {["w-[134px]", "w-[158px]", "w-[88px]", "w-[116px]", "w-[86px]", "w-[122px]"].map((width) => (
                <Skeleton key={width} className={cn("h-8 shrink-0 rounded-[10px]", width)} />
              ))}
            </div>
          </div>
          <Skeleton className="h-full w-[124px] shrink-0 rounded-[16px]" />
        </div>
      </div>
    </div>
  );
}

export function VideoGeneratorSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="relative w-full pt-4 pb-20 lg:-mx-2 lg:-mt-5 lg:-mb-12 lg:flex lg:w-auto lg:items-start lg:gap-3 lg:pt-1 lg:pb-2">
      {/* Phones: the title, the switch, then the settings one under the other */}
      <div className="lg:hidden">
        <h1 className="vs-title text-3xl text-heading">AI Video Generator</h1>
        <p className="mt-1 text-sm text-subtle">Generate stunning, trending videos by AI.</p>
        <div className="mt-5 flex h-8 gap-6">
          <SkeletonLine className="w-16" />
          <SkeletonLine className="w-12" />
        </div>
        <Skeleton className="mt-4 h-11 w-full rounded-[12px]" />
        <div className="mt-4 flex flex-col gap-3">
          {["h-40", "h-[126px]", "h-[176px]"].map((height) => (
            <div key={height} className="rounded-[20px] px-[17px] py-[17px] shadow-[inset_0_0_0_1px_var(--vs-line-soft)]">
              <SkeletonLine className="w-14" />
              <Skeleton className={cn("mt-3 w-full rounded-[16px]", height)} />
            </div>
          ))}
        </div>
      </div>

      {/* The control panel: tabs, model, frames, prompt, settings, Generate */}
      <div className="vs-side-lg hidden h-[calc(100dvh-var(--app-nav-h)-24px)] w-[360px] shrink-0 flex-col gap-2 p-3 pt-1 lg:flex">
        <div className="mb-1 flex h-11 shrink-0 items-center gap-5 border-b border-(--vs-line-soft) px-2">
          <SkeletonLine className="w-12" />
          <SkeletonLine className="w-20" />
          <SkeletonLine className="w-12" />
        </div>
        <Skeleton className="h-[104px] w-full shrink-0 rounded-[16px]" />
        <div className="grid shrink-0 grid-cols-2 gap-2">
          <Skeleton className="h-24 rounded-[16px]" />
          <Skeleton className="h-24 rounded-[16px]" />
        </div>
        <Skeleton className="h-[174px] w-full shrink-0 rounded-[16px]" />
        <Skeleton className="h-14 w-full shrink-0 rounded-[14px]" />
        <div className="grid shrink-0 grid-cols-2 gap-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-14 rounded-[14px]" />
          ))}
        </div>
        <Skeleton className="mt-auto h-12 w-full shrink-0 rounded-[12px]" />
      </div>

      {/* The canvas: wordmark, a line, three steps */}
      <div className="hidden min-w-0 flex-1 flex-col items-center justify-center rounded-[24px] border border-(--vs-line-soft) p-6 lg:flex lg:min-h-[calc(100dvh-var(--app-nav-h)-24px)] xl:p-8">
        <Skeleton className="h-40 w-[min(100%,620px)] rounded-[22px]" />
        <div className="mt-5">
          <SkeletonLine line="h-6" className="w-80" />
        </div>
        <StepsSkeleton className="mt-10" />
      </div>
    </div>
  );
}

/** studio/HowItWorks: three pictures, each with its number and two lines. */
function StepsSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("flex w-full gap-3 overflow-hidden md:grid md:grid-cols-3", className)}>
      {[0, 1, 2].map((i) => (
        <div key={i} className="overflow-hidden rounded-[24px] [background-image:var(--vs-step)] max-md:w-[300px] max-md:shrink-0">
          <div className="flex h-[200px] items-center justify-center">
            <Skeleton className="h-32 w-24 rounded-[16px]" />
          </div>
          <div className="flex gap-3.5 p-4">
            <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1">
              <SkeletonLine line="h-6" className="w-28" />
              <div className="mt-1">
                <SkeletonLine className="h-2.5 w-full" />
                <SkeletonLine className="h-2.5 w-2/3" />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function VoiceoverSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="w-full pt-4 pb-16 lg:-mx-2 lg:-mt-5 lg:w-auto lg:pt-1 lg:pb-0">
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[360px_minmax(0,1fr)] lg:gap-3">
        {/* The canvas: wordmark, then the script field */}
        <div className="flex min-w-0 flex-col items-center justify-center lg:min-h-[calc(100dvh-var(--app-nav-h)-24px)] lg:rounded-[24px] lg:border lg:border-(--vs-line-soft) lg:p-6 xl:p-8">
          <Skeleton className="h-12 w-[min(100%,620px)] rounded-2xl lg:h-20" />
          <Skeleton className="mt-5 h-4 w-72 max-w-full rounded-[6px]" />
          <Skeleton className="mt-7 h-[340px] w-full max-w-[980px] rounded-[24px] lg:mt-9" />
          <Skeleton className="mt-3 h-12 w-full rounded-xl lg:hidden" />
        </div>

        {/* The control panel: tabs, voice, model, mode, sliders, Generate */}
        <div className="vs-side flex flex-col gap-2 p-3 pt-1 lg:order-first lg:h-[calc(100dvh-var(--app-nav-h)-24px)]">
          <div className="mb-1 flex h-11 items-center gap-5 border-b border-(--vs-line-soft) px-2">
            <Skeleton className="h-3.5 w-14 rounded-[6px]" />
            <Skeleton className="h-3.5 w-12 rounded-[6px]" />
          </div>
          <Skeleton className="h-[116px] w-full rounded-2xl" />
          <Skeleton className="h-14 w-full rounded-[14px]" />
          <div className="grid grid-cols-2 gap-2">
            <Skeleton className="h-[84px] rounded-[14px]" />
            <Skeleton className="h-[84px] rounded-[14px]" />
          </div>
          <Skeleton className="mt-8 h-[250px] w-full rounded-[14px]" />
          <Skeleton className="mt-auto hidden h-12 w-full rounded-xl lg:block" />
        </div>
      </div>
    </div>
  );
}

export function ScriptsSkeleton() {
  return (
    <div role="status" aria-label="Loading">
      <StageSkeleton title="h-10 w-[336px] sm:h-[79px] sm:w-[660px]" text={["w-72", "w-60"]}>
        {/* The brief, with the transcript and SOP tiles beside it */}
        <div className={cn(COMPOSER, "flex flex-col gap-4 p-3 sm:h-[202px] sm:flex-row")}>
          <div className="h-[150px] flex-1 px-2 pt-1 sm:h-auto">
            <SkeletonLine line="h-6" className="w-11/12" />
            <SkeletonLine line="h-6" className="w-3/5" />
          </div>
          <div className="flex shrink-0 flex-col gap-3 sm:w-[248px]">
            <div className="grid grid-cols-2 gap-3">
              <Skeleton className="rounded-[12px] max-md:h-24 md:aspect-square" />
              <Skeleton className="rounded-[12px] max-md:h-24 md:aspect-square" />
            </div>
            <Skeleton className="h-12 rounded-[12px]" />
          </div>
        </div>
      </StageSkeleton>

      <div className="mt-12 sm:mt-16">
        <div className="flex flex-col gap-3 sm:h-10 sm:flex-row sm:items-center sm:justify-between">
          <SectionTitleSkeleton className="w-56 sm:w-[278px]" />
          <Skeleton className="h-10 w-full rounded-[12px] sm:w-72" />
        </div>
        <ScriptGridSkeleton />
      </div>
    </div>
  );
}

/** Recently created scripts: a sheet of text on a grey card. */
export function ScriptGridSkeleton() {
  return (
    <div className="mt-4 grid grid-cols-1 gap-x-3.5 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-60 overflow-hidden rounded-[16px] bg-(--vs-fill) px-5 pt-5">
          <div className="h-full rounded-t-[12px] bg-(--vs-panel) p-4">
            {["w-1/2", "w-4/5", "w-11/12", "w-3/4", "w-5/6"].map((width) => (
              <SkeletonLine key={width} className={width} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function TranscriptsSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="flex w-full flex-col pb-16">
      <StageSkeleton title="h-[46px] w-[336px] sm:h-[82px] sm:w-[600px]" text={["w-80", "w-72"]}>
        <LinkFieldSkeleton className="h-[68px]" button="w-[100px] sm:w-[118px]" />
        <div className="mt-4 flex h-6 items-center justify-center">
          <SkeletonLine className="w-72" />
        </div>
      </StageSkeleton>

      <div className="mt-12 flex flex-col gap-4 sm:mt-16">
        <div className="flex flex-col gap-4 sm:h-9 sm:flex-row sm:items-center sm:justify-between">
          <SectionTitleSkeleton className="w-[104px] sm:w-[122px]" />
          <div className="flex gap-2">
            <Skeleton className="h-9 flex-1 rounded-[10px] sm:w-64 sm:flex-none" />
            <Skeleton className="h-9 w-[104px] rounded-[10px]" />
          </div>
        </div>
        <div className="flex h-11 items-center gap-1 overflow-hidden">
          {["w-[42px]", "w-[88px]", "w-[92px]", "w-[78px]", "w-16"].map((width) => (
            <Skeleton key={width} className={cn("h-[34px] shrink-0 rounded-[9px]", width)} />
          ))}
        </div>
        <TranscriptGridSkeleton />
      </div>
    </div>
  );
}

/** The transcript history's cards: a cover, a title, a line, its source. */
export function TranscriptGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-2.5 md:grid-cols-2 md:gap-3 xl:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex h-[116px] gap-3.5 rounded-[14px] bg-(--vs-fill) p-2.5">
          <Skeleton className="h-24 w-[68px] shrink-0 rounded-[10px]" />
          <div className="flex min-w-0 flex-1 flex-col pt-1">
            <SkeletonLine className="w-4/5" />
            <SkeletonLine className="h-2.5 w-3/5" />
            <div className="mt-auto">
              <SkeletonLine className="h-2.5 w-36" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ClippingSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="flex w-full flex-col pb-20">
      <StageSkeleton title="h-10 w-[343px] sm:h-[84px] sm:w-[720px]">
        {/* The link, then the clip length and Generate */}
        <div className={cn(COMPOSER, "p-2.5")}>
          <div className="flex h-14 items-center gap-3 pl-2.5">
            <Skeleton className="h-5 w-5 rounded-[6px]" />
            <SkeletonLine className="w-40" />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex h-[42px] rounded-[12px] bg-(--vs-track) p-[3px] sm:w-[306px]">
              <div className="h-full w-1/4 rounded-[9px] bg-white dark:bg-white/14" />
            </div>
            <Skeleton className="h-11 rounded-[14px] sm:w-[136px]" />
          </div>
        </div>
        <div className="mt-4 flex justify-center">
          <SkeletonLine className="w-72" />
        </div>
      </StageSkeleton>

      <div className="mt-14">
        <div className="flex h-9 items-center justify-between sm:h-8">
          <SectionTitleSkeleton className="w-[154px] sm:w-[188px]" />
          <SkeletonLine className="w-20" />
        </div>
        <div className="-mx-4 mt-3 flex gap-3 overflow-hidden px-4 sm:mx-0 sm:gap-4 sm:px-0">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="w-[62vw] max-w-56 shrink-0 sm:w-56">
              <Skeleton className="aspect-video w-full rounded-[14px]" />
              <div className="mt-2">
                <SkeletonLine className="w-11/12" />
                <SkeletonLine className="h-2.5 w-20" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
