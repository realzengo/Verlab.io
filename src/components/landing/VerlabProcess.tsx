"use client";

import { type ReactNode } from "react";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { VerifiedBadge } from "@/components/landing/VerifiedBadge";
import { BendIllustration, FormulaIllustration, NicheIllustration } from "@/components/landing/ProcessIllustrations";

const TRUST_AVATARS = [
  "/reviewers/reviewer-01.jpeg",
  "/reviewers/reviewer-04.jpeg",
  "/reviewers/reviewer-03.jpeg",
  "/reviewers/reviewer-06.jpeg",
  "/reviewers/reviewer-08.jpeg",
];

// The stage slot keeps the illustration canvas's proportions (400 wide,
// ~320 of drawn height), so it never leaves an empty band at any width.
const STAGE_ASPECT = "400 / 320";

const STAGE_FADE =
  "linear-gradient(to bottom, black 0%, black 80%, rgba(0,0,0,0.55) 92%, transparent 100%)";

/** A numbered step: the illustration on a blue-lit stage, the copy under it. */
function CardShell({
  step,
  title,
  description,
  children,
}: {
  step: number;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[20px] bg-(image:--vs-step) shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]">
      <div className="relative shrink-0 overflow-hidden" style={{ aspectRatio: STAGE_ASPECT }}>
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(62%_58%_at_50%_52%,rgba(26,75,255,0.55)_0%,rgba(26,75,255,0.14)_58%,transparent_100%)]" />
        <div
          aria-hidden
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage: "radial-gradient(rgba(255,255,255,0.35) 0.7px, transparent 1px)",
            backgroundSize: "10px 10px",
            WebkitMaskImage: "linear-gradient(to bottom, black 0%, black 40%, transparent 92%)",
            maskImage: "linear-gradient(to bottom, black 0%, black 40%, transparent 92%)",
          }}
        />
        <div className="absolute inset-0 overflow-hidden" style={{ WebkitMaskImage: STAGE_FADE, maskImage: STAGE_FADE }}>
          {children}
        </div>
      </div>

      <div className="flex flex-1 flex-col px-5 pb-6 pt-2 sm:px-6">
        <span className="inline-flex h-7 w-fit items-center rounded-full border border-white/10 bg-white/5 px-3 text-xs font-medium text-white/80 shadow-[inset_0_2px_3px_rgba(255,255,255,0.05)]">
          Step {step}
        </span>
        <h3 className="mt-3 text-lg font-semibold tracking-[-0.01em] text-white sm:text-xl">{title}</h3>
        <p className="mt-1.5 text-sm leading-[1.5] text-white/55">{description}</p>
      </div>
    </div>
  );
}

function StepOneCard() {
  return (
    <CardShell step={1} title="Find a Viral Niche" description="Start with a proven video that already has millions of views.">
      <NicheIllustration />
    </CardShell>
  );
}

function StepTwoCard() {
  return (
    <CardShell
      step={2}
      title="Extract the Formula"
      description="Our AI extracts the template, hook and pattern kept, topic stripped out."
    >
      <FormulaIllustration />
    </CardShell>
  );
}

function StepThreeCard() {
  return (
    <CardShell
      step={3}
      title="Bend & Dominate"
      description="Keep the psychology, swap the topic, and generate your non-competitive script."
    >
      <BendIllustration />
    </CardShell>
  );
}

export function VerlabProcess() {
  return (
    <section className="w-full py-10 sm:py-14 lg:py-16">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
        <div className="text-center">
          <VerifiedBadge label="How It Works" className="mb-5 sm:mb-6" />
          <h2 className="vs-title vs-title-fade text-[30px] leading-[1.04] sm:text-[44px] lg:text-[56px]">
            Go Viral in 3 Simple Steps
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base text-white/55 sm:text-lg">
            Discover viral ideas, extract what makes them work, and transform them into unique scripts tailored to your niche.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 items-stretch gap-3 sm:mt-12 md:grid-cols-3 md:gap-4">
          <div className="h-full">
            <StepOneCard />
          </div>
          <div className="h-full">
            <StepTwoCard />
          </div>
          <div className="h-full">
            <StepThreeCard />
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center text-center sm:mt-10">
          <a
            href="/pricing"
            className="vs-btn h-12 rounded-xl! px-8 text-base"
          >
            Get Started
            <ArrowUpRight className="h-[18px] w-[18px]" strokeWidth={2.25} />
          </a>

          <div className="mt-5 flex items-center -space-x-3">
            {TRUST_AVATARS.map((src, i) => (
              <Image
                key={src}
                src={src}
                alt=""
                width={40}
                height={40}
                className="h-9 w-9 rounded-full object-cover ring-2 ring-black sm:h-10 sm:w-10"
                style={{ zIndex: TRUST_AVATARS.length - i }}
              />
            ))}
          </div>
          <p className="mt-3 text-sm font-medium text-white/50">Trusted by 50k+ Creators</p>
        </div>
      </div>
    </section>
  );
}
