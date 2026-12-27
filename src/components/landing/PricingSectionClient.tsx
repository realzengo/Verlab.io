"use client";

import type { ComparisonRow, PricingFrequency, PricingPlan } from "@/lib/types";
import { PricingTable } from "@/components/pricing/PricingTable";
import { PricingComparisonTable } from "@/components/pricing/PricingComparisonTable";
import { PricingFinePrint } from "@/components/pricing/PricingFinePrint";
import { APP_URL } from "@/lib/constants";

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
  return (
    <div className="relative isolate">
      <div>
        <PricingTable
          plans={plans}
          ctaHref={APP_URL}
          authenticated={authenticated}
          currentPlanId={currentPlanId}
          subscriptionStatus={subscriptionStatus}
          subscriptionPeriod={subscriptionPeriod}
        />
        <PricingFinePrint className="mt-8 sm:mt-10" />
      </div>

      {showComparison && (
        <div className="mt-8 overflow-x-auto sm:mt-12">
          <PricingComparisonTable plans={plans} rows={comparisonRows} />
        </div>
      )}
    </div>
  );
}
