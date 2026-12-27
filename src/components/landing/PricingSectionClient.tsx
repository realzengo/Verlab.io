"use client";

import { useRef } from "react";
import type { Variants } from "framer-motion";
import type { ComparisonRow, PricingFrequency, PricingPlan } from "@/lib/types";
import { TimelineContent } from "@/components/ui/timeline-animation";
import { PricingTable } from "@/components/pricing/PricingTable";
import { PricingComparisonTable } from "@/components/pricing/PricingComparisonTable";
import { PricingFinePrint } from "@/components/pricing/PricingFinePrint";
import { APP_URL } from "@/lib/constants";

const revealVariants: Variants = {
  visible: (i: number) => ({
    y: 0,
    opacity: 1,
    filter: "blur(0px)",
    transition: { delay: i * 0.15, duration: 0.5 },
  }),
  hidden: { filter: "blur(10px)", y: -20, opacity: 0 },
};

export function PricingSectionClient({
  plans,
  comparisonRows,
  authenticated,
  currentPlanId = null,
  subscriptionStatus = null,
  subscriptionPeriod = null,
  showComparison = true,
}: {
  plans: PricingPlan[];
  comparisonRows: ComparisonRow[];
  authenticated: boolean;
  currentPlanId?: string | null;
  subscriptionStatus?: string | null;
  subscriptionPeriod?: PricingFrequency | null;
  showComparison?: boolean;
}) {
  const sectionRef = useRef<HTMLDivElement>(null);

  return (
    <div ref={sectionRef} className="relative isolate">

      <div className="mx-auto text-center">
        <TimelineContent
          as="span"
          animationNum={0}
          timelineRef={sectionRef}
          customVariants={revealVariants}
          className="text-sm font-medium text-subtle"
        >
          Pricing
        </TimelineContent>
        <TimelineContent
          as="h2"
          animationNum={1}
          timelineRef={sectionRef}
          customVariants={revealVariants}
          className="vs-title mt-3.5 whitespace-nowrap text-[clamp(18px,6.3vw,60px)] leading-[1.04] text-heading"
        >
          Simple, transparent pricing
          <br />
          <span className="vs-lit-text">for creators.</span>
        </TimelineContent>
        <TimelineContent
          as="p"
          animationNum={2}
          timelineRef={sectionRef}
          customVariants={revealVariants}
          className="mt-3 whitespace-nowrap text-[12.5px] text-subtle sm:mt-4 sm:whitespace-normal sm:text-[17px]"
        >
          Reverse-engineer viral videos into your own scripts.
        </TimelineContent>
      </div>

      <TimelineContent as="div" animationNum={3} timelineRef={sectionRef} customVariants={revealVariants} className="mt-8 sm:mt-10">
        <PricingTable
          plans={plans}
          ctaHref={APP_URL}
          authenticated={authenticated}
          currentPlanId={currentPlanId}
          subscriptionStatus={subscriptionStatus}
          subscriptionPeriod={subscriptionPeriod}
        />
        <PricingFinePrint className="mt-8 sm:mt-10" />
      </TimelineContent>

      {showComparison && (
        <div className="mt-8 overflow-x-auto sm:mt-12">
          <PricingComparisonTable plans={plans} rows={comparisonRows} />
        </div>
      )}
    </div>
  );
}
