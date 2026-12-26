import type { ReactNode } from "react";
import { Play } from "lucide-react";
import { Title3D, type Title3DName } from "@/components/studio/Title3D";
import { SceneRow, type SceneCard } from "@/components/studio/SceneRow";
import { cn } from "@/lib/utils";

// The opening of a tool page: its own wordmark, one field, and a straight row
// of upright pictures showing what comes out of it.

export function ToolStage({ pill, title, accent, accent3d, titleClass = "w-[min(88vw,720px)]", text, cards, children }: { pill: ReactNode; /** The quiet line above the wordmark. */ title?: string; accent: string; accent3d: Title3DName; titleClass?: string; text?: string; cards?: SceneCard[]; children: ReactNode }) {
  return (
    <section className="relative flex flex-col items-center pb-6 pt-10 text-center sm:pt-14">
      <span className="flex h-8 items-center gap-2 text-[13px] font-medium text-subtle">{pill}</span>
      <h1 className="mt-4 flex max-w-full flex-col items-center text-[22px] font-semibold leading-none tracking-[-0.03em] text-heading sm:text-[30px]">
        {title && <span className="mb-4 sm:mb-5">{title} </span>}
        <Title3D name={accent3d} text={accent} className={titleClass} />
      </h1>
      {text && <p className="mt-6 max-w-[480px] text-balance text-base leading-6 text-body sm:text-[17px]">{text}</p>}
      <div className="relative mt-8 w-full max-w-[760px]">{children}</div>
      {cards && <SceneRow cards={cards} className="mt-10 max-w-[1240px] sm:mt-12" />}
    </section>
  );
}

export interface HowStep {
  title: string;
  text: string;
  art: ReactNode;
}

/** How a tool works, in three pictures. */
export function HowItWorks({ title, steps, className, compact = false }: { title?: string; steps: HowStep[]; className?: string; compact?: boolean }) {
  return (
    <section className={className}>
      {title && <h2 className="vs-title vs-title-fade mb-6 text-center text-[28px] leading-none text-heading sm:text-[40px]">{title}</h2>}
      <ol className={cn("grid gap-3 md:grid-cols-3", !compact && "lg:gap-4")}>
        {steps.map((step, index) => (
          <li key={step.title} className="group/step flex min-w-0 flex-col overflow-hidden rounded-[24px] [background-image:var(--vs-step)]">
            <div aria-hidden className={cn("relative overflow-hidden", compact ? "h-[200px]" : "h-[250px]")}>
              {step.art}
            </div>
            <div className={cn("flex items-start gap-3.5", compact ? "p-4" : "px-6 pb-6 pt-5")}>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-(--vs-panel) text-sm font-semibold text-heading">{index + 1}</span>
              <div className="min-w-0 text-left">
                <h3 className={cn("font-semibold tracking-[-0.025em] text-heading", compact ? "text-base leading-6" : "text-xl leading-7")}>{step.title}</h3>
                <p className="mt-1 text-sm leading-5 text-subtle">{step.text}</p>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Pieces the step pictures are put together from
// ---------------------------------------------------------------------------

/** A picture, tilted and centered; `className` moves and turns it. */
export function StepPhoto({ src, className, lit, play }: { src: string; className?: string; lit?: boolean; play?: boolean }) {
  return (
    <span
      className={cn(
        "absolute left-1/2 top-1/2 block overflow-hidden rounded-[16px] transition-transform duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)]",
        lit ? "shadow-[0_0_0_2px_var(--vs-brand),0_18px_44px_-12px_rgba(26,75,255,0.6)]" : "shadow-[0_0_0_1px_var(--vs-line),0_18px_40px_-16px_rgba(0,0,0,0.5)]",
        className
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- static art */}
      <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
      {play && (
        <span className="absolute inset-0 m-auto flex h-11 w-11 items-center justify-center rounded-full bg-black/45 text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.3)]">
          <Play className="ml-0.5 h-4 w-4 fill-current" />
        </span>
      )}
    </span>
  );
}

/** A floating piece of interface on top of a picture. */
export function StepGlass({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("vs-pop absolute flex items-center gap-2 rounded-[14px] px-3 py-2.5 text-[13px] font-medium text-heading", className)}>
      {children}
    </span>
  );
}

/** Lines of text being typed. */
export function StepLines({ widths = [92, 60] }: { widths?: number[] }) {
  return (
    <span className="flex w-full flex-col gap-1.5">
      {widths.map((width, i) => (
        <span key={i} className="h-1.5 rounded-full bg-heading/25" style={{ width: `${width}%` }} />
      ))}
    </span>
  );
}
