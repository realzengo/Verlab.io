/** The small glass label above a section title. */
export function VerifiedBadge({ label, className = "" }: { label: string; className?: string }) {
  return (
    <div
      className={`inline-flex h-7 items-center gap-2 rounded-full bg-(--vs-grey) px-3.5 ${className}`}
    >
      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#2f62ff] shadow-[0_0_8px_2px_rgba(47,98,255,0.7)]" />
      <span className="text-[12px] font-medium leading-none tracking-[0.01em] text-heading sm:text-[13px]">{label}</span>
    </div>
  );
}
