import { Skeleton } from "@/components/ui/Skeleton";

// Mirrors one BendCandidateCard: the lit stage, a large title, three example
// titles, then the full-width button.
export function BendCandidateSkeleton() {
  return (
    <div className="vs-viewer flex flex-col rounded-[24px]! p-2">
      <Skeleton className="h-[196px] w-full rounded-[17px] sm:h-[220px]" />
      <div className="flex flex-1 flex-col px-3 pb-3 pt-5 sm:px-4 sm:pb-4">
        <Skeleton className="h-7 w-4/5 rounded-lg" />
        <Skeleton className="mt-2 h-7 w-1/2 rounded-lg" />
        <div className="mt-6 flex flex-col gap-7 pb-3">
          <Skeleton className="h-3.5 w-full rounded-full" />
          <Skeleton className="h-3.5 w-5/6 rounded-full" />
          <Skeleton className="h-3.5 w-4/6 rounded-full" />
        </div>
        <Skeleton className="mt-5 h-11 w-full rounded-xl" />
      </div>
    </div>
  );
}
