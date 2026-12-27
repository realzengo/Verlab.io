import { Skeleton } from "@/components/ui/Skeleton";

// Mirrors one BendCandidateCard: angle and round tools, a large title,
// three example titles, then the full-width button.
export function BendCandidateSkeleton() {
  return (
    <div className="vs-group flex min-h-[380px] flex-col rounded-[20px]! p-5 sm:p-6">
      <div className="flex h-9 items-center justify-between">
        <Skeleton className="h-3.5 w-16 rounded-full" />
        <Skeleton className="h-9 w-20 rounded-full" />
      </div>
      <Skeleton className="mt-5 h-8 w-4/5 rounded-lg" />
      <Skeleton className="mt-2 h-8 w-1/2 rounded-lg" />
      <div className="mt-6 flex flex-col gap-3.5">
        <Skeleton className="h-3.5 w-full rounded-full" />
        <Skeleton className="h-3.5 w-5/6 rounded-full" />
        <Skeleton className="h-3.5 w-4/6 rounded-full" />
      </div>
      <Skeleton className="mt-auto h-11 w-full rounded-xl" />
    </div>
  );
}
