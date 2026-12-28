import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { HeroFilm } from "./site/HeroFilm";

function Star() {
  return (
    <svg aria-hidden viewBox="0.49 0 19.02 18.09" className="h-2.5 w-[10.5px]">
      <polygon points="10,0 12.25,6.91 19.51,6.91 13.63,11.18 15.88,18.09 10,13.82 4.12,18.09 6.37,11.18 0.49,6.91 7.75,6.91" fill="#1668e3" />
    </svg>
  );
}

/** One line of the hero coming up into place. Plain CSS, so the words never wait for the script. */
function Rise({ delay, className, children }: { delay: number; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("vs-rise", className)} style={{ animationDelay: `${delay}s` }}>
      {children}
    </div>
  );
}

/** Lines of light running from the edges of the page down to the film. */
function SideLines({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 420 900" fill="none" className={className}>
      <defs>
        <linearGradient id="st-line" x1="0" y1="0" x2="420" y2="900" gradientUnits="userSpaceOnUse">
          <stop stopColor="#1f7df0" stopOpacity="0" />
          <stop offset="0.45" stopColor="#1f7df0" stopOpacity="0.6" />
          <stop offset="1" stopColor="#0b5ed6" stopOpacity="0.9" />
        </linearGradient>
      </defs>
      {Array.from({ length: 8 }).map((_, i) => (
        <path key={i} d={`M${-60 + i * 6} ${40 + i * 66} C ${90 + i * 14} ${150 + i * 62}, ${120 + i * 30} ${430 + i * 40}, ${230 + i * 27} 900`} stroke="url(#st-line)" strokeWidth="2" className="st-flow" style={{ animationDuration: `${2.4 + i * 0.35}s` }} />
      ))}
    </svg>
  );
}

// One laurel branch: where each leaf grows, the way it points and its size.
const LEAVES = [
  [17.1, 35.2, 184, 1.0],
  [17.1, 35.2, 252, 0.82],
  [12.0, 30.0, 205, 0.93],
  [12.0, 30.0, 273, 0.76],
  [9.3, 23.4, 226, 0.86],
  [9.3, 23.4, 294, 0.71],
  [9.4, 16.3, 247, 0.79],
  [9.4, 16.3, 315, 0.65],
  [12.2, 9.8, 268, 0.72],
  [12.2, 9.8, 336, 0.59],
  [17.4, 4.6, 289, 0.65],
  [17.4, 4.6, 357, 0.53],
];

/** Half of the wreath round the number of users. */
function Laurel({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 -4 26 48" fill="#4a9dfa" className={cn("h-11 w-[24px] shrink-0", className)}>
      {LEAVES.map(([x, y, turn, size]) => (
        <path key={`${x} ${turn}`} d="M0 0C2.2-2.6 6-2.7 9 0C6 1.7 2.4 1.7 0 0Z" transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`} />
      ))}
    </svg>
  );
}

/** White from the first line: one promise, two ways in, and the film
 * floating on blue light, with lines running down to it from both sides. */
export function Hero() {
  return (
    <section className="relative isolate z-[1] overflow-x-clip bg-white px-4 sm:px-6 sm:pb-44">
      <div aria-hidden className="st-hero-air absolute inset-x-0 top-0 -z-20 h-[min(820px,100%)]" />
      <SideLines className="absolute left-0 top-0 -z-10 hidden h-[900px] w-[420px] lg:block" />
      <SideLines className="absolute right-0 top-0 -z-10 hidden h-[900px] w-[420px] -scale-x-100 lg:block" />

      <div className="mx-auto flex max-w-[980px] flex-col items-center pt-[92px] text-center sm:pt-[124px]">
        <Rise delay={0} className="flex items-center gap-2 whitespace-nowrap">
          <Laurel />
          <span>
            <span aria-hidden className="flex justify-center gap-[3px]">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} />
              ))}
            </span>
            <span className="mt-1.5 block text-[14px] font-medium leading-[18px] tracking-[-0.015em] text-body">
              <b className="font-semibold text-heading">8,000</b> users worldwide
            </span>
          </span>
          <Laurel className="-scale-x-100" />
        </Rise>

        {/* Three short lines on a phone, so the words can be large; two from `sm`. */}
        <h1 className="st-title mt-4 whitespace-nowrap text-[clamp(35px,10.8vw,46px)] leading-[1.07]! text-heading sm:mt-5 sm:text-[56px] sm:leading-[1.04]! lg:text-[64px]">
          <Rise delay={0.08}>
            Build a <br className="sm:hidden" />
            non-competitive
          </Rise>
          <Rise delay={0.16} className="pb-[0.1em] text-[#1668e3]">
            faceless page
          </Rise>
        </h1>

        <Rise delay={0.24}>
          <p className="mx-auto mt-2 max-w-[340px] text-balance text-[16px] leading-6 tracking-[-0.02em] text-[#565d6b] sm:mt-3.5 sm:max-w-[440px] sm:text-[18px] sm:leading-7">Find the niche, write the script and make the video, all in one place.</p>
        </Rise>

        <Rise delay={0.32} className="mt-5 flex w-full flex-col gap-2.5 sm:mt-8 sm:w-auto sm:flex-row sm:gap-3">
          <Link href="/pricing" className="vs-btn group h-12 gap-2 rounded-[12px]! text-[16px] font-medium! tracking-[-0.02em] sm:w-[200px]">
            Get Started
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
          <Link href="#tools" className="inline-flex h-12 items-center justify-center rounded-[12px] bg-white text-[16px] font-medium tracking-[-0.02em] text-heading shadow-[0_0_0_1px_rgba(12,18,32,0.1),0_10px_24px_-14px_rgba(12,24,60,0.4)] outline-none transition-colors hover:bg-[#f6f8fb] focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 sm:w-[160px]">
            See the tools
          </Link>
        </Rise>
      </div>

      <div className="vs-rise relative mx-auto mt-8 max-w-[1240px] [--rise:80px] sm:mt-[72px]" style={{ animationDelay: "0.42s" }}>
        <HeroFilm />
      </div>
    </section>
  );
}
