import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: { label: string; href: string };
  /** Extra classes, e.g. `flex-1 justify-center` to fill a stretched panel. */
  className?: string;
}

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center gap-3 rounded-[20px] border border-dashed border-(--vs-line) bg-(--vs-fill) px-6 py-16 text-center", className)}>
      <div className="vs-tile h-12 w-12 rounded-[14px]">
        <Icon className="h-5 w-5 text-primary" />
      </div>
      <h3 className="vs-title text-xl leading-tight text-heading">{title}</h3>
      <p className="max-w-sm text-sm text-subtle">{description}</p>
      {action && (
        <Button href={action.href} size="sm" className="mt-2">
          {action.label}
        </Button>
      )}
    </div>
  );
}
