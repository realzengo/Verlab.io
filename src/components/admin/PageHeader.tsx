import type { ReactNode } from "react";

/**
 * Every admin page opens the same way: a big title, one line on what the
 * page is for, and the page's own actions on the right.
 */
export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: ReactNode;
  /** Actions or status, right-aligned. */
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="vs-title vs-title-fade text-[36px]! leading-none! text-heading sm:text-[48px]!">{title}</h1>
        {description && <p className="mt-3 max-w-2xl text-[15px] leading-6 text-subtle">{description}</p>}
      </div>
      {children && <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

/** Pages render per request, so the data really is live as of this load. */
export function LiveIndicator({ label = "Live" }: { label?: string }) {
  return (
    <span className="inline-flex h-9 items-center gap-2 rounded-full admin-tile pl-3 pr-3.5 text-[13px] font-medium text-heading">
      <span className="h-1.5 w-1.5 rounded-full bg-(--viz-good) shadow-[0_0_0_3px_color-mix(in_srgb,var(--viz-good)_18%,transparent)]" />
      {label}
    </span>
  );
}
