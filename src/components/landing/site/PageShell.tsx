import type { ReactNode } from "react";
import { Footer } from "@/components/landing/Footer";
import { Nav } from "@/components/landing/Nav";
import { cn } from "@/lib/utils";
import { DotWaves } from "./DotWaves";
import "./site.css";

/** Every inner page of the site: a dark stage with its title, the content on
 * a white sheet lying over it, and the shared footer. A `light` page is white
 * from its first line, with only a breath of blue behind the title. */
export function PageShell({
  title,
  accent,
  text,
  badge,
  actions,
  size = "h1",
  sheetClassName,
  light = false,
  children,
}: {
  title: ReactNode;
  /** The second line, in the light blue. */
  accent?: ReactNode;
  text?: ReactNode;
  badge?: ReactNode;
  actions?: ReactNode;
  /** h2 for long titles. */
  size?: "h1" | "h2";
  sheetClassName?: string;
  light?: boolean;
  children: ReactNode;
}) {
  if (light) {
    return (
      <div className="st-light relative isolate flex min-h-screen flex-col overflow-x-clip bg-white text-body">
        <div aria-hidden className="st-dawn absolute inset-x-0 top-0 -z-10 h-[980px]" />
        <Nav />
        <main className="flex-1">
          <header className="vs-rise mx-auto flex max-w-[900px] flex-col items-center px-4 pb-9 pt-[116px] text-center sm:px-6 sm:pb-12 sm:pt-[144px]">
            <h1 className={cn("st-title text-heading", size === "h1" ? "st-h1" : "st-h2")}>
              {title}
              {accent && <span className="st-sky block pb-[0.1em]">{accent}</span>}
            </h1>
            {text && <div className="mt-4 max-w-[560px] text-balance text-[17px] leading-[1.6] text-body sm:text-[19px]">{text}</div>}
            {actions && <div className="mt-8 flex w-full flex-col items-center">{actions}</div>}
          </header>
          <div className={sheetClassName}>{children}</div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[#01040c] text-body">
      <Nav startDark />
      <main className="flex-1">
        <header data-tone="dark" className="st-dark relative isolate overflow-hidden px-4 pb-[104px] pt-[124px] sm:px-6 sm:pb-[136px] sm:pt-[156px]">
          <DotWaves className="absolute inset-0 -z-10 h-full w-full opacity-60 [mask-image:radial-gradient(62%_74%_at_50%_44%,transparent_44%,#000)]" />
          <div aria-hidden className="st-rise-light absolute bottom-0 left-1/2 -z-10 h-[78%] w-[max(1100px,100%)] -translate-x-1/2" />
          <div className="vs-rise mx-auto flex max-w-[880px] flex-col items-center text-center">
            {badge && <span className="st-badge mb-6">{badge}</span>}
            <h1 className={cn("st-title text-white", size === "h1" ? "st-h1" : "st-h2")}>
              {title}
              {accent && <span className="st-sky block pb-[0.1em]">{accent}</span>}
            </h1>
            {text && <div className="mt-5 max-w-[560px] text-balance text-[17px] leading-[1.6] text-white/70 sm:text-[18px]">{text}</div>}
            {actions && <div className="mt-8 flex w-full flex-col items-center">{actions}</div>}
          </div>
        </header>
        <div className={cn("relative z-10 -mt-9 rounded-t-[28px] bg-white sm:-mt-11 sm:rounded-t-[44px]", sheetClassName)}>{children}</div>
      </main>
      <Footer />
    </div>
  );
}
