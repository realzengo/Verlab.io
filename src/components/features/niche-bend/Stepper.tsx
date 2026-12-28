import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS: { step: 1 | 2 | 3; label: string }[] = [
  { step: 1, label: "Analyze" },
  { step: 2, label: "Choose a bend" },
  { step: 3, label: "Your SOP" },
];

/** Where you are, as three marks joined by a line. It scrolls away with the page:
 * a bar floating over the content collides with the page's own bars. */
export function Stepper({
  currentStep,
  onStepClick,
}: {
  currentStep: 1 | 2 | 3;
  onStepClick?: (step: 1 | 2 | 3) => void;
}) {
  return (
    <nav aria-label="Progress" className="flex items-center justify-center gap-2 sm:gap-3">
      {STEPS.map(({ step, label }) => {
        const complete = step < currentStep;
        const current = step === currentStep;
        const clickable = complete && !!onStepClick;
        return (
          <div key={step} className="flex items-center gap-2 sm:gap-3">
            {step > 1 && <span aria-hidden className={cn("h-px w-4 sm:w-12", step <= currentStep ? "bg-primary" : "bg-(--vs-line)")} />}
            <button
              type="button"
              disabled={!clickable}
              onClick={() => onStepClick?.(step)}
              aria-current={current ? "step" : undefined}
              className={cn(
                "group flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full text-[13px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-primary sm:gap-2 sm:text-sm",
                current || complete ? "text-heading" : "text-subtle",
                clickable && "cursor-pointer"
              )}
            >
              <span
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
                  current ? "bg-primary text-white" : complete ? "bg-primary/12 text-primary transition-colors group-hover:bg-primary/20" : "bg-(--vs-grey) text-subtle"
                )}
              >
                {complete ? <Check className="h-3.5 w-3.5" strokeWidth={2.5} /> : step}
              </span>
              {label}
            </button>
          </div>
        );
      })}
    </nav>
  );
}
