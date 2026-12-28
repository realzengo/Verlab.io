import { cn } from "@/lib/utils";

/** The app icon: the white V on its blue tile. */
export function VerlabMark({ className }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- static brand icon
  return <img src="/logos/verlab-app-icon.png" alt="" loading="lazy" className={cn("object-contain", className)} />;
}
