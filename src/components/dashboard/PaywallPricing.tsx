"use client";

import { useEffect, useState } from "react";
import { PricingCard } from "@/components/pricing/PricingCard";
import { PricingFinePrint } from "@/components/pricing/PricingFinePrint";
import { TURNSTILE_PENDING_MESSAGE, TurnstileWidget, useTurnstile } from "@/components/security/Turnstile";
import { PricingFrequencyToggle } from "@/components/pricing/PricingFrequencyToggle";
import { PRICING_PLANS } from "@/lib/mock/pricing";
import { fetchPricingPlans } from "@/lib/pricing-plans";
import type { PricingFrequency, PricingPlan } from "@/lib/types";
import { useResetOnPageRestore } from "@/lib/hooks/useResetOnPageRestore";

function maxYearlyPercentOff(plans: PricingPlan[]): number {
  return plans.reduce((max, plan) => {
    if (plan.monthlyOnly || plan.price.monthly === 0) return max;
    const percentOff = Math.round(((plan.price.monthly * 12 - plan.price.yearly) / (plan.price.monthly * 12)) * 100);
    return Math.max(max, percentOff);
  }, 0);
}

/**
 * Takes over the main content area (sidebar and top bar stay live) for a
 * signed-in user with no active subscription and no spendable credits --
 * see the x-paywalled header set in proxy.ts. Nothing here is blurred or
 * inert: the user can still browse the sidebar, check settings, or log out
 * while picking a plan.
 */
export function PaywallPricing({ hasNeverPaid }: { hasNeverPaid: boolean }) {
  const [plans, setPlans] = useState<PricingPlan[]>(PRICING_PLANS);
  const [frequency, setFrequency] = useState<PricingFrequency>("monthly");
  const [checkingOutPlanId, setCheckingOutPlanId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const turnstile = useTurnstile();

  useResetOnPageRestore(() => setCheckingOutPlanId(null));

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const livePlans = await fetchPricingPlans();
      if (!cancelled && livePlans) setPlans(livePlans);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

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
        body: JSON.stringify({ planId: plan.id, period: frequency, turnstileToken: turnstile.consume() }),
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
    <div className="mx-auto flex max-w-6xl flex-col items-center pb-8 pt-4 sm:pt-10">
      {hasNeverPaid && (
        <span className="mb-7 inline-flex -skew-x-12 items-center justify-center rounded-md bg-[linear-gradient(155deg,#5c86ff,#1a4bff_60%)] px-2.5 py-1 sm:px-3.5 sm:py-1.5">
          <span className="inline-block skew-x-12 text-center text-xs font-extrabold italic uppercase tracking-wide text-white sm:text-sm">
            Powerful Tools. Predictable Prices.
          </span>
        </span>
      )}
      <h1 className="max-w-2xl vs-title text-center text-3xl leading-none text-heading sm:text-[44px]">
        {hasNeverPaid ? "Choose a plan" : "Pick up where you left off"}
      </h1>
      <p className="mt-3 max-w-lg text-center text-sm text-body sm:text-base">
        {hasNeverPaid
          ? "Every Verlab tool needs an active plan. Pick the one that fits, and cancel anytime."
          : "Your subscription has ended -- resubscribe to get back into your dashboard."}
      </p>

      <div className="mt-8">
        <PricingFrequencyToggle frequency={frequency} onChange={setFrequency} savePercent={savePercent || undefined} />
      </div>

      {error && <p className="mb-4 text-sm text-danger">{error}</p>}

      <div className="mx-auto grid w-full max-w-md grid-cols-1 items-stretch gap-4 lg:max-w-[1080px] lg:grid-cols-3">
        {plans.map((plan) => (
          <PricingCard
            key={plan.id}
            plan={{ ...plan, cta: checkingOutPlanId === plan.id ? "Starting checkout…" : plan.cta }}
            plans={plans}
            frequency={frequency}
            onSelect={handleSelect}
          />
        ))}
      </div>
      <TurnstileWidget onToken={turnstile.setToken} resetKey={turnstile.resetKey} className="mt-6" />
      <PricingFinePrint className="mt-8" />
    </div>
  );
}
