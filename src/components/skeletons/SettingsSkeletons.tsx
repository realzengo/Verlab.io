import type { ReactNode } from "react";
import { Skeleton, SkeletonLine } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";

// Loading screens for the settings tabs. The tab skeletons render inside
// settings/layout.tsx (which keeps its own header and tab bar on screen), so
// they cover the tab content only; SettingsShellSkeleton stands in for that
// layout when the whole settings segment is still loading. Shapes mirror
// components/settings/SettingsSection.tsx -- update both together.

/** Label + description on the left, a button on the right. */
function RowSkeleton({ labelWidth = "w-28", descriptionWidth = "w-56", buttonWidth = "w-[52px]" }: { labelWidth?: string; descriptionWidth?: string; buttonWidth?: string }) {
  return (
    <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0">
        <SkeletonLine className={labelWidth} />
        <div className="mt-0.5">
          <SkeletonLine className={cn("h-2.5", descriptionWidth)} />
        </div>
      </div>
      <Skeleton className={cn("h-9 shrink-0 rounded-[10px]", buttonWidth)} />
    </div>
  );
}

function SectionSkeleton({
  description = false,
  action = false,
  children,
}: {
  description?: boolean;
  action?: boolean;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <SkeletonLine line="h-6" className="h-4 w-28" />
          {description && (
            <div className="mt-0.5">
              <SkeletonLine className="h-2.5 w-56" />
            </div>
          )}
        </div>
        {action && <Skeleton className="h-9 w-28 shrink-0 rounded-[10px]" />}
      </div>
      <div className="vs-group mt-4 flex flex-col gap-1 rounded-[20px]! p-1.5 *:rounded-[14px] *:bg-(--vs-panel) dark:*:bg-white/[0.04]">{children}</div>
    </div>
  );
}

export function SettingsShellSkeleton({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[960px] pb-16 pt-2 text-heading sm:pt-6">
      {/* The heading never changes, so it is shown for real */}
      <h1 className="vs-title text-[28px] leading-none text-heading sm:text-[40px]">Settings</h1>
      <div className="mt-5">
        <div className="-mx-4 flex gap-6 overflow-hidden border-b border-(--vs-line) px-4 sm:mx-0 sm:gap-7 sm:px-0">
          {["w-14", "w-[84px]", "w-14"].map((width, i) => (
            <div key={i} className="flex h-10 shrink-0 items-center gap-2">
              <Skeleton className="h-[18px] w-[18px] rounded-[6px]" />
              <Skeleton className={cn("h-3 rounded-[6px]", width)} />
            </div>
          ))}
        </div>
        <div className="mt-8 min-w-0">{children}</div>
      </div>
    </div>
  );
}

export function AccountSettingsSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-10">
      <SectionSkeleton description>
        <div className="flex items-center gap-4 px-5 py-4">
          <Skeleton className="h-12 w-12 shrink-0 rounded-full" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-3.5 w-32 rounded-[6px]" />
            <Skeleton className="h-3.5 w-48 rounded-[6px]" />
          </div>
        </div>
        <RowSkeleton labelWidth="w-20" />
        <RowSkeleton labelWidth="w-12" descriptionWidth="w-60" />
      </SectionSkeleton>

      <SectionSkeleton>
        <RowSkeleton descriptionWidth="w-32" />
        <RowSkeleton labelWidth="w-24" descriptionWidth="w-64" />
      </SectionSkeleton>

      <SectionSkeleton>
        <RowSkeleton labelWidth="w-16" descriptionWidth="w-52" />
        <RowSkeleton descriptionWidth="w-80" />
      </SectionSkeleton>
    </div>
  );
}

export function SubscriptionSettingsSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-10">
      <SectionSkeleton description>
        <RowSkeleton labelWidth="w-20" descriptionWidth="w-60" buttonWidth="w-[146px]" />
        <RowSkeleton labelWidth="w-36" descriptionWidth="w-72" buttonWidth="w-40" />
      </SectionSkeleton>
      <SectionSkeleton description>
        <div className="px-5 py-4">
          <SkeletonLine className="w-32" />
          <div className="mt-0.5">
            <SkeletonLine className="h-2.5 w-full" />
            <SkeletonLine className="h-2.5 w-2/3" />
          </div>
        </div>
        <RowSkeleton labelWidth="w-24" descriptionWidth="w-96" buttonWidth="w-[118px]" />
        <RowSkeleton labelWidth="w-28" descriptionWidth="w-80" buttonWidth="w-[98px]" />
      </SectionSkeleton>
    </div>
  );
}

export function CreditsSettingsSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-10">
      <SectionSkeleton>
        <div className="flex items-center justify-between gap-6 px-5 py-6">
          <div className="flex flex-col gap-3">
            <Skeleton className="h-3.5 w-28 rounded-[6px]" />
            <Skeleton className="h-11 w-40 rounded-[12px]" />
          </div>
          <Skeleton className="h-10 w-[100px] shrink-0 rounded-[10px]" />
        </div>
        <RowSkeleton labelWidth="w-24" descriptionWidth="w-12" buttonWidth="w-[112px]" />
      </SectionSkeleton>

      <SectionSkeleton description action>
        <div className="flex h-10 items-center justify-between px-5">
          <Skeleton className="h-2.5 w-14 rounded-[6px]" />
          <Skeleton className="h-2.5 w-12 rounded-[6px]" />
        </div>
        {["w-40", "w-32", "w-48", "w-36", "w-44"].map((width, i) => (
          <div key={i} className="flex items-center justify-between gap-4 px-5 py-4">
            <Skeleton className={cn("h-3.5 rounded-[6px]", width)} />
            <Skeleton className="hidden h-3.5 w-32 rounded-[6px] sm:block" />
            <Skeleton className="h-3.5 w-12 rounded-[6px]" />
          </div>
        ))}
      </SectionSkeleton>
    </div>
  );
}

export function SecuritySettingsSkeleton() {
  return (
    <div role="status" aria-label="Loading">
      <SectionSkeleton description>
        <RowSkeleton labelWidth="w-20" descriptionWidth="w-72" />
      </SectionSkeleton>
    </div>
  );
}

export function ConnectedAppsSettingsSkeleton() {
  return (
    <div role="status" aria-label="Loading">
      <SectionSkeleton description action>
        <div className="flex items-center gap-3 px-5 py-4">
          <Skeleton className="h-9 w-9 shrink-0 rounded-lg" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-3.5 w-28 rounded-[6px]" />
            <Skeleton className="h-3 w-20 rounded-[6px]" />
          </div>
          <Skeleton className="h-9 w-24 shrink-0 rounded-[10px]" />
        </div>
      </SectionSkeleton>
    </div>
  );
}
