import { Skeleton, SkeletonLine } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";

// Route-level loading screens for the dashboard pages. Each one mirrors its
// page's real wrappers, grid and card chrome so the content swaps in without
// the layout jumping -- if a page's layout changes, update its skeleton too.

export function HomeSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-14 pt-1 sm:gap-[76px]">
      {/* The three big tools */}
      <section className="-mx-4 flex gap-4 overflow-hidden px-4 md:-mx-5 md:px-5 lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-5 lg:px-0">
        {["w-44", "w-52", "w-40"].map((width) => (
          <div key={width} className="w-[84vw] max-w-[512px] shrink-0 lg:w-auto lg:max-w-none">
            <Skeleton className="aspect-video w-full rounded-[20px]" />
            <div className="mt-3">
              <SkeletonLine className={width} />
            </div>
          </div>
        ))}
      </section>

      {/* The niche banner beside the models */}
      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Skeleton className="h-[450px] w-full rounded-[24px] sm:h-[300px] xl:h-auto" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {Array.from({ length: 9 }, (_, i) => (
            <div key={i} className="h-[152px] rounded-[16px] p-4 shadow-[inset_0_0_0_1px_var(--vs-line-soft)]">
              <div className="flex items-start justify-between">
                <Skeleton className="h-9 w-9 rounded-[10px]" />
                <Skeleton className="h-4 w-10 rounded-[5px]" />
              </div>
              <div className="mt-6">
                <SkeletonLine className="w-24" />
                <SkeletonLine className="h-2.5 w-32" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

// The /tools card grid: as many 320px+ columns as fit, but never more than
// four. Each track's minimum is at least a quarter of the row (less the
// three gaps, minus 1px of rounding slack), so extra width -- a collapsed
// sidebar, a big screen -- widens the cards instead of adding a fifth column.
export const TOOLS_GRID =
  "grid max-sm:grid-cols-2 max-sm:[&>*:last-child:nth-child(odd)]:col-span-2 max-sm:gap-x-3! max-sm:gap-y-6! sm:grid-cols-[repeat(auto-fit,minmax(min(100%,max(320px,calc((100%_-_3_*_1.25rem)/4_-_1px))),1fr))] gap-x-4 gap-y-8 sm:gap-x-5 sm:gap-y-10";

export function ToolsSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="w-full pt-2">
      <div className={TOOLS_GRID}>
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i}>
            <Skeleton className="aspect-video w-full rounded-[16px]" />
            <div className="mt-3">
              <SkeletonLine className="w-32" />
              <div className="mt-1">
                <SkeletonLine className="h-2.5 w-11/12" />
                <SkeletonLine className="h-2.5 w-3/5" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** NicheFinder's results grid, shared with its skeletons so the two can't
 * drift. Columns follow the grid's own width (its nearest `@container`), not
 * the viewport: 2 / 3 / 5 / 6 across keeps each 9:16 cover roughly 170-290px
 * wide, and every count divides the 30 videos left under the spotlight. */
export const VIDEO_GRID = "grid grid-cols-2 gap-2 @xl:grid-cols-3 @xl:gap-3 @4xl:grid-cols-5 @6xl:grid-cols-6";

/** Stand-in for NicheFinder's TrendingVideoCard: the same 9:16 cover with
 * its mark on top and the number and name at its foot. */
export function VideoCardSkeleton() {
  return (
    <div className="relative aspect-[9/16] overflow-hidden rounded-[18px] bg-(--vs-fill)">
      <Skeleton className="absolute left-2.5 top-2.5 h-7 w-7 rounded-[9px]" />
      <div className="absolute inset-x-0 bottom-0 p-3">
        <Skeleton className="h-6 w-20 rounded-[8px]" />
        <div className="mt-2">
          <SkeletonLine className="w-28" />
        </div>
      </div>
    </div>
  );
}

/** Must render inside an `@container` (NicheFinder's section, or
 * NichesSkeleton's root) -- VIDEO_GRID's columns are container queries. */
export function VideoGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className={VIDEO_GRID}>
      {Array.from({ length: count }, (_, i) => (
        <VideoCardSkeleton key={i} />
      ))}
    </div>
  );
}

/** The wordmark comes from the top bar, which stays on screen. */
export function NichesSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="@container">
      <div className="flex flex-col items-center pb-12 sm:pb-16">
        <SkeletonLine line="h-6" className="w-80" />
        <SkeletonLine line="h-6" className="w-64" />
        <Skeleton className="my-1.5 h-3 w-52 rounded-[6px] sm:hidden" />
        <div className="mt-7 flex h-16 w-full max-w-[760px] items-center gap-3 rounded-[24px] bg-(--vs-panel) p-2 pl-[18px] shadow-[inset_0_0_0_1px_var(--vs-line-soft)] sm:h-[76px] sm:p-2.5 sm:pl-5">
          <Skeleton className="h-5 w-5 rounded-[6px]" />
          <SkeletonLine className="w-40" />
          <Skeleton className="ml-auto h-12 w-12 shrink-0 rounded-[14px] sm:w-[107px]" />
        </div>
      </div>

      <div className="flex h-10 items-center justify-between">
        <div className="flex gap-4 sm:gap-6">
          <Skeleton className="h-6 w-[104px] rounded-[8px] sm:h-8 sm:w-[140px] sm:rounded-[10px]" />
          <Skeleton className="h-6 w-16 rounded-[8px] sm:h-8 sm:w-[84px] sm:rounded-[10px]" />
        </div>
        <Skeleton className="h-10 w-[134px] rounded-[12px] @lg:w-[269px]" />
      </div>

      <div className="flex items-center gap-2 py-3">
        <div className="flex min-w-0 flex-1 gap-1 overflow-hidden">
          {["w-[98px]", "w-[76px]", "w-[72px]", "w-[70px]", "w-20", "w-[94px]", "w-28", "w-[118px]", "w-20", "w-[92px]"].map((width, i) => (
            <Skeleton key={i} className={cn("h-10 shrink-0 rounded-[12px]", width)} />
          ))}
        </div>
        <Skeleton className="h-10 w-10 shrink-0 rounded-[12px] lg:w-[98px]" />
        <Skeleton className="h-10 w-10 shrink-0 rounded-[12px] lg:w-[134px]" />
      </div>

      {/* Number one, then the next five */}
      <div className="grid gap-2 @xl:gap-3 @4xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="flex gap-4 rounded-[26px] bg-(--vs-fill) p-2 @xl:gap-7 @xl:p-3">
          <Skeleton className="aspect-[9/16] w-[42%] shrink-0 rounded-[18px] @xl:w-[264px]" />
          <div className="flex min-w-0 flex-1 flex-col py-2 pr-2 @xl:py-4 @xl:pr-4">
            <SkeletonLine className="w-44" />
            <Skeleton className="mt-2 h-10 w-28 rounded-[10px] @xl:h-20 @xl:w-56 @xl:rounded-[16px]" />
            <div className="mt-4">
              <SkeletonLine line="h-7" className="h-4 w-11/12" />
              <SkeletonLine line="h-7" className="h-4 w-3/5" />
            </div>
            <Skeleton className="mt-auto h-10 w-full rounded-[12px] @xl:h-12 @xl:w-[180px]" />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex min-h-[84px] flex-1 items-center gap-3 rounded-[18px] bg-(--vs-fill) p-2 pr-4 @xl:gap-4 @xl:pr-5">
              <Skeleton className="mx-1 h-7 w-6 shrink-0 rounded-[7px] @xl:mx-2" />
              <Skeleton className="h-[68px] w-[52px] shrink-0 rounded-[11px]" />
              <div className="min-w-0 flex-1">
                <SkeletonLine className="w-4/5" />
                <SkeletonLine className="h-2.5 w-28" />
              </div>
              <Skeleton className="h-5 w-12 shrink-0 rounded-[7px]" />
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 @xl:mt-3">
        <VideoGridSkeleton />
      </div>
    </div>
  );
}

export function LibrarySkeleton() {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-5 pt-1">
      {/* The heading never changes, so it is shown for real */}
      <div>
        <h1 className="vs-title text-[28px] leading-none text-heading sm:text-[40px]">Library</h1>
        <p className="mt-2 text-sm text-subtle">Every image, video and voiceover you&apos;ve generated, in one place.</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1">
          {["w-10", "w-[70px]", "w-[60px]", "w-[92px]"].map((width) => (
            <Skeleton key={width} className={cn("h-[34px] rounded-[9px]", width)} />
          ))}
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-[34px] w-[122px] rounded-[9px]" />
          <Skeleton className="h-[34px] w-[114px] rounded-[9px]" />
        </div>
      </div>

      {/* The wall: every tile its own height */}
      <div className="columns-2 gap-3.5 sm:columns-3 lg:columns-4 xl:columns-5">
        {[178, 100, 133, 178, 56, 178, 100, 178, 133, 178].map((height, i) => (
          <Skeleton key={i} className="mb-3.5 w-full break-inside-avoid rounded-[10px]" style={{ aspectRatio: `100 / ${height}` }} />
        ))}
      </div>
    </div>
  );
}

/** A saved bend's SOP: the title and its sections, the channel card beside. */
export function SopSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-8 pb-16 lg:flex-row lg:items-start lg:gap-10">
      <div className="min-w-0 flex-1">
        <Skeleton className="h-9 w-11/12 rounded-[10px] sm:h-14 sm:w-3/4 sm:rounded-[14px]" />
        <Skeleton className="mt-2 h-9 w-3/5 rounded-[10px] sm:h-14 sm:w-1/2 sm:rounded-[14px]" />
        <div className="mt-4">
          <SkeletonLine line="h-6" className="w-96" />
        </div>
        <div className="mt-6 flex gap-1 overflow-hidden py-2.5">
          {["w-20", "w-24", "w-16", "w-28", "w-20"].map((width, i) => (
            <Skeleton key={i} className={cn("h-9 shrink-0 rounded-[10px]", width)} />
          ))}
        </div>
        <div className="mt-6 flex flex-col gap-12">
          {[0, 1].map((section) => (
            <div key={section}>
              <Skeleton className="h-6 w-40 rounded-[8px] sm:h-7" />
              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="vs-group p-4 sm:p-5">
                    <SkeletonLine className="w-20" />
                    <div className="mt-2">
                      <SkeletonLine className="w-full" />
                      <SkeletonLine className="w-3/4" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="vs-viewer flex w-full shrink-0 flex-col gap-3 p-3 max-lg:hidden lg:w-[340px]">
        <div className="flex items-center gap-3 p-1">
          <Skeleton className="h-11 w-11 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1">
            <SkeletonLine className="w-32" />
            <SkeletonLine className="h-2.5 w-20" />
          </div>
        </div>
        <Skeleton className="h-40 w-full rounded-[14px]" />
        <Skeleton className="h-11 w-full rounded-[12px]" />
        <Skeleton className="h-10 w-full rounded-[12px]" />
      </div>
    </div>
  );
}

/** library/[jobId]: the way back, then the SOP. */
export function LibraryItemSkeleton() {
  return (
    <div className="flex flex-col gap-6 pt-1">
      <Skeleton className="h-9 w-[92px] rounded-full" />
      <SopSkeleton />
    </div>
  );
}

export function McpSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="mx-auto w-full max-w-[1180px]">
      <section className="flex flex-col items-center pt-6 sm:pt-8">
        {/* Claude / ChatGPT */}
        <div className="flex h-[42px] w-[209px] gap-1 rounded-[12px] bg-(--vs-track) p-[3px] sm:w-[225px]">
          <div className="h-full flex-1 rounded-[9px] bg-white dark:bg-white/14" />
          <div className="flex-1" />
        </div>

        {/* The chat: its name, the question, the answer on its way */}
        <div className="mt-6 w-full">
          <div className="mx-auto h-[250px] w-full max-w-[460px] [mask-image:linear-gradient(180deg,#000_58%,transparent_96%)] sm:h-[280px]">
            <div className="h-full rounded-[22px] bg-(--vs-panel) px-5 pt-4 shadow-[inset_0_0_0_1px_var(--vs-line)]">
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-4 rounded-[5px]" />
                <SkeletonLine className="w-14" />
              </div>
              <Skeleton className="ml-auto mt-3 h-[60px] w-[78%] rounded-[16px] rounded-br-[5px]" />
              <div className="mt-3 flex items-center gap-2">
                <Skeleton className="h-5 w-5 rounded-[6px]" />
                <SkeletonLine className="w-28" />
              </div>
              <Skeleton className="mt-3 h-[150px] w-full rounded-[14px]" />
            </div>
          </div>
        </div>

        {/* The headline: two lines, three on a phone */}
        <div className="mt-5 flex w-full flex-col items-center">
          {["w-[262px] sm:w-[640px]", "w-[284px] sm:w-[600px]", "w-[182px] sm:hidden"].map((width) => (
            <div key={width} className={cn("flex h-[38px] max-w-full items-center sm:h-[62.7px]", width)}>
              <Skeleton className="h-7 w-full rounded-[9px] sm:h-11 sm:rounded-[13px]" />
            </div>
          ))}
        </div>

        <div className="mt-7 flex w-full flex-col items-stretch justify-center gap-2.5 sm:w-auto sm:flex-row sm:items-center">
          <Skeleton className="h-12 rounded-[12px] sm:w-[236px]" />
          <div className="flex h-12 items-center justify-center rounded-[12px] shadow-[inset_0_0_0_1px_var(--vs-line)] sm:w-[168px]">
            <Skeleton className="h-3 w-28 rounded-[6px]" />
          </div>
        </div>
      </section>

      {/* The examples: three tabs, then the picture and its prompt */}
      <section className="mt-14 flex flex-col items-center sm:mt-20">
        <div className="flex h-[42px] w-full max-w-[453px] gap-1 rounded-[12px] bg-(--vs-track) p-[3px]">
          <div className="h-full flex-1 rounded-[9px] bg-white dark:bg-white/14" />
          <div className="flex-1" />
          <div className="flex-1" />
        </div>
        <div className="mt-4 grid w-full gap-5 rounded-[24px] bg-(--vs-panel) p-2 shadow-[0_0_0_1px_var(--vs-line-soft)] lg:grid-cols-[1.55fr_1fr]">
          <Skeleton className="aspect-[4/3] w-full rounded-[17px] lg:aspect-[1.42]" />
          <div className="flex flex-col p-3 lg:py-5 lg:pr-6">
            <SkeletonLine line="h-7" className="h-4 w-36" />
            <div className="mb-8 mt-3">
              <SkeletonLine line="h-6" className="w-full" />
              <SkeletonLine line="h-6" className="w-11/12" />
              <SkeletonLine line="h-6" className="w-3/5" />
            </div>
            <div className="mt-auto grid grid-cols-2 gap-2 sm:flex">
              <Skeleton className="h-11 rounded-[10px] sm:h-9 sm:w-36" />
              <Skeleton className="h-11 rounded-[10px] sm:h-9 sm:w-24" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

/** Fallback for any /app route without a dedicated skeleton. */
export function GenericPageSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-6 pt-1">
      <div>
        <Skeleton className="h-7 w-56 max-w-full rounded-[9px] sm:h-10 sm:w-72 sm:rounded-[12px]" />
        <div className="mt-2">
          <SkeletonLine className="w-80" />
        </div>
      </div>
      <Skeleton className="h-64 w-full rounded-[24px]" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-40 rounded-[20px]" />
        ))}
      </div>
    </div>
  );
}
