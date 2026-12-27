"use client";

import { useState } from "react";
import type { PricingFrequency, PricingPlan } from "@/lib/types";
import { PricingCard } from "@/components/pricing/PricingCard";
import { TURNSTILE_PENDING_MESSAGE, TurnstileWidget, useTurnstile } from "@/components/security/Turnstile";
import { PricingFrequencyToggle } from "@/components/pricing/PricingFrequencyToggle";
import { useResetOnPageRestore } from "@/lib/hooks/useResetOnPageRestore";

function maxYearlyPercentOff(plans: PricingPlan[]): number {
  return plans.reduce((max, plan) => {
    if (plan.monthlyOnly || plan.price.monthly === 0) return max;
    const percentOff = Math.round(((plan.price.monthly * 12 - plan.price.yearly) / (plan.price.monthly * 12)) * 100);
    return Math.max(max, percentOff);
  }, 0);
}

export function PricingTable({
  plans,
  ctaHref,
  authenticated,
  currentPlanId = null,
  subscriptionStatus = null,
  subscriptionPeriod = null,
}: {
  plans: PricingPlan[];
  /** Where logged-out visitors are sent instead of straight to checkout. */
  ctaHref?: string;
  /** When true, ignores ctaHref and starts a Whop checkout for the signed-in user instead. */
  authenticated?: boolean;
  /** The signed-in user's active plan id -- marks that card as current and disables its CTA. */
  currentPlanId?: string | null;
  /** Whop's status for the current plan's membership -- recolors/relabels that card's badge. */
  subscriptionStatus?: string | null;
  /** The cycle the signed-in user is actually billed on -- opens the toggle on that cycle and gates the "Current Plan" badge so it never shows next to a price they didn't agree to. */
  subscriptionPeriod?: PricingFrequency | null;
}) {
  // Opens on the subscriber's actual billing cycle so "Current Plan" never
  // shows next to a price they didn't agree to; defaults to "monthly" so
  // everyone else sees the entry price first. subscriptionPeriod is
  // server-fetched and fixed for the page's lifetime, so a lazy initializer
  // (rather than an effect) is enough to pick it up.
  const [frequency, setFrequency] = useState<PricingFrequency>(() => subscriptionPeriod ?? "monthly");
  const [checkingOutPlanId, setCheckingOutPlanId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const turnstile = useTurnstile();

  useResetOnPageRestore(() => setCheckingOutPlanId(null));

  async function handleSelect(plan: PricingPlan) {
    setError(null);
    if (!turnstile.ready) {
      setError(TURNSTILE_PENDING_MESSAGE);
      return;
    }
    setCheckingOutPlanId(plan.id);
    try {
      const res = await fetch("/api/checkout/subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: plan.id,
          period: frequency === "yearly" ? "yearly" : "monthly",
          turnstileToken: turnstile.consume(),
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.url) {
        setError(data.error ?? "Could not start checkout");
        setCheckingOutPlanId(null);
        return;
      }

      window.location.href = data.url;
    } catch {
      setError("Could not start checkout. Please try again.");
      setCheckingOutPlanId(null);
    }
  }

  const savePercent = maxYearlyPercentOff(plans);

  return (
    <div className="flex flex-col items-center">
      <PricingFrequencyToggle frequency={frequency} onChange={setFrequency} savePercent={savePercent || undefined} />
      <div className="mx-auto grid w-full max-w-md grid-cols-1 items-stretch gap-6 lg:max-w-[1200px] lg:grid-cols-3 lg:gap-5">
        {plans.map((plan) =>
          authenticated ? (
            <PricingCard
              key={plan.id}
              plan={{ ...plan, cta: checkingOutPlanId === plan.id ? "Starting checkout…" : plan.cta }}
              plans={plans}
              frequency={frequency}
              onSelect={handleSelect}
              isCurrentPlan={plan.id === currentPlanId && frequency === (subscriptionPeriod ?? "monthly")}
              subscriptionStatus={subscriptionStatus}
            />
          ) : (
            <PricingCard key={plan.id} plan={plan} plans={plans} frequency={frequency} ctaHref={ctaHref} />
          )
        )}
      </div>
      {authenticated && <TurnstileWidget onToken={turnstile.setToken} resetKey={turnstile.resetKey} className="mt-6" />}
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
}
