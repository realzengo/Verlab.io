import { forwardRef, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface PlasticButtonProps {
  text: ReactNode;
  loading?: boolean;
  loadingText?: ReactNode;
  disabled?: boolean;
  trailing?: ReactNode;
  onClick?(): void;
  className?: string;
  type?: "button" | "submit";
  /** Submitted with the form, for forms with more than one submit button. */
  name?: string;
  value?: string;
}

// The Generate button: one clean brand face with a barely visible
// gradient (`.vs-generate`, globals.css).
export const PlasticButton = forwardRef<HTMLButtonElement, PlasticButtonProps>(
  ({ text, loading = false, loadingText = "Generating…", disabled = false, trailing, onClick, className, type = "button", name, value }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        name={name}
        value={value}
        onClick={onClick}
        disabled={disabled || loading}
        className={cn(
          "vs-generate inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-1.75 text-sm",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none",
          className
        )}
      >
        <span className="relative z-10 flex items-center gap-1.5">
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {loadingText}
            </>
          ) : (
            <>
              {text}
              {trailing}
            </>
          )}
        </span>
      </button>
    );
  }
);

PlasticButton.displayName = "PlasticButton";
