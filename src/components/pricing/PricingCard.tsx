import NumberFlow from "@number-flow/react";
import { AlertTriangle, Check, Clock, Coins, Sparkle } from "lucide-react";
import type { PricingFrequency, PricingPlan } from "@/lib/types";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";

// The glossy head art of each tier (globals.css, "Plan cards"). A plan added
// from the admin that isn't one of these gets the quiet graphite one.
function headClass(plan: PricingPlan): string {
  if (plan.recommended) return "plan-head-pro";
  return plan.id === "scale" ? "plan-head-scale" : "plan-head-core";
}

// The reference always shows a per-month figure -- in yearly mode that's the
// discounted monthly-equivalent (annual total / 12), with the real annual
// total moved into the subtext ("per month, billed at $X per year").
// The plan's first feature is its credit line ("1,250 Credits (Across every
// AI tool)"), written per month. A yearly plan grants the whole year's
// credits at once (12x, see findSubscriptionPlanByPlanId in config/whop.ts),
// so the yearly toggle shows that real amount instead of the monthly figure.
const CREDITS_FEATURE = /^[\d,]+\s+Credits\b/i;

function featuresFor(plan: PricingPlan, isYearly: boolean): PricingPlan["features"] {
  if (!isYearly || !plan.creditsPerPeriod) return plan.features;
  return plan.features.map((feature) =>
    CREDITS_FEATURE.test(feature.text)
      ? {
          ...feature,
          text: `${(plan.creditsPerPeriod! * 12).toLocaleString("en-US")} Credits per year (Added up front, ${plan.creditsPerPeriod!.toLocaleString("en-US")}/month)`,
        }
      : feature
  );
}

const HEAD_CHIP =
  "inline-flex h-7 items-center gap-1.5 rounded-full bg-black/25 px-2.5 text-xs font-semibold text-white";

// "AI Script Writer (Generate & edit scripts)": what you get, then the detail
// in a quieter tone.
function splitFeature(text: string): [string, string | null] {
  const match = /^(.*?)\s*\((.+)\)\s*$/.exec(text);
  return match ? [match[1], match[2]] : [text, null];
}

function SaveChip({ percent }: { percent: number }) {
  return (
    <span className="ml-2 inline-flex h-5 items-center rounded-md bg-[linear-gradient(100deg,#ff2f9e,#c81fd0)] px-1.5 text-[11px] font-semibold leading-none text-white">
      Save {percent}%
    </span>
  );
}

function yearlySavePercent(plan: PricingPlan): number {
  if (plan.monthlyOnly || plan.price.monthly === 0) return 0;
  return Math.round(((plan.price.monthly * 12 - plan.price.yearly) / (plan.price.monthly * 12)) * 100);
}

export function PricingCard({
  plan,
  frequency,
  onSelect,
  ctaHref,
  compact = false,
  isCurrentPlan = false,
  subscriptionStatus = null,
}: {
  plan: PricingPlan;
  frequency: PricingFrequency;
  onSelect?: (plan: PricingPlan) => void;
  ctaHref?: string;
  /** For narrow containers (e.g. the admin preview). */
  compact?: boolean;
  /** The plan the signed-in user is already subscribed to — swaps the CTA for a disabled "Current Plan" state so they can't re-purchase it. */
  isCurrentPlan?: boolean;
  /** Whop's status for the current plan's membership -- only meaningful when isCurrentPlan, recolors/relabels the badge for "canceling" (still active, ending at period end) and "past_due" (payment failed). */
  subscriptionStatus?: string | null;
}) {
  const tone = plan.recommended ? "text-primary dark:text-[#7d9bff]" : plan.id === "scale" ? "text-[#d42698] dark:text-[#ff6cc6]" : "text-heading";
  const yearlyUnavailable = plan.monthlyOnly && frequency === "yearly";
  const isYearly = frequency === "yearly";
  const price = isYearly ? Math.round(plan.price.yearly / 12) : plan.price.monthly;
  const savePercent = isYearly ? yearlySavePercent(plan) : 0;
  const features = featuresFor(plan, isYearly);

  const ctaClassName =
    "flex h-11 w-full items-center justify-center rounded-[12px] bg-white text-center text-sm font-semibold text-[#131416] shadow-[inset_0_-2px_4px_rgba(12,16,40,0.16),0_1px_2px_rgba(12,16,40,0.18)] transition-[transform,background-color] duration-200 hover:bg-[#eef1f8] active:scale-[0.98] disabled:pointer-events-none disabled:bg-white/20 disabled:text-white/80 disabled:shadow-none";
  const [creditFeature, ...otherFeatures] = features;
  const credit = creditFeature ? splitFeature(creditFeature.text) : null;

  return (
    <article className={cn("relative isolate flex h-full w-full flex-col rounded-[28px] p-2 text-left", !compact && "min-w-0")}>
      {/* The recommended plan is the one with a frame: light running round it. */}
      {plan.recommended && (
        <>
          <span aria-hidden className="vs-neon vs-neon-tall absolute inset-0 -z-10 overflow-hidden rounded-[inherit]" />
          <span aria-hidden className="absolute inset-[2px] -z-10 rounded-[26px] bg-(--vs-panel)" />
        </>
      )}
      <div className={cn("plan-head flex min-h-[216px] flex-col rounded-[22px] px-4 pb-4 pt-3", headClass(plan))}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-inherit! text-[32px] font-medium leading-10 tracking-[-0.03em]">{plan.name}</h2>
          {isCurrentPlan ? (
            subscriptionStatus === "canceling" ? (
              <Badge variant="warning">
                <Clock className="h-3 w-3" />
                Ending soon
              </Badge>
            ) : subscriptionStatus === "past_due" ? (
              <Badge variant="danger">
                <AlertTriangle className="h-3 w-3" />
                Past due
              </Badge>
            ) : (
              <span className={HEAD_CHIP}>Current Plan</span>
            )
          ) : (
            plan.recommended && (
              <span className={HEAD_CHIP}>
                <Sparkle className="h-3 w-3 fill-current" /> Most Popular
              </span>
            )
          )}
        </div>
        <p className="text-sm font-medium leading-5 text-white/80">{plan.info}</p>

        <div className="mt-auto pt-6">
          {yearlyUnavailable ? (
            <p className="mb-3 text-[13px] text-white/75">Not available on yearly billing</p>
          ) : (
            <div className="mb-3 flex flex-wrap items-end gap-x-2 gap-y-1">
              {savePercent > 0 && (
                <span className="text-xl font-medium leading-8 text-white/55 line-through">${plan.price.monthly}</span>
              )}
              <span className="text-[36px] font-medium leading-10 tracking-[-0.03em]">
                $<NumberFlow value={price} />
              </span>
              <span className="pb-1 text-xs leading-4 text-white/75">
                {isYearly ? `per month, billed at $${plan.price.yearly} per year` : "billed monthly"}
              </span>
            </div>
          )}
          {isCurrentPlan ? (
            <button type="button" disabled className={ctaClassName}>
              Current Plan
            </button>
          ) : yearlyUnavailable ? (
            <button type="button" disabled className={ctaClassName}>
              {plan.cta}
            </button>
          ) : ctaHref ? (
            <a href={ctaHref} className={ctaClassName}>
              {plan.cta}
              {savePercent > 0 && <SaveChip percent={savePercent} />}
            </a>
          ) : (
            <button type="button" onClick={() => onSelect?.(plan)} className={ctaClassName}>
              {plan.cta}
              {savePercent > 0 && <SaveChip percent={savePercent} />}
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col px-4 pb-5 pt-5">
        {credit && (
          <p className="flex items-start gap-2.5 text-[15px] leading-5">
            <Coins className={cn("mt-px h-[18px] w-[18px] shrink-0", tone)} strokeWidth={2} />
            <span>
              <span className={cn("font-semibold", tone)}>{credit[0]}</span>
              {credit[1] && <span className="mt-0.5 block text-[13px] text-subtle">{credit[1]}</span>}
            </span>
          </p>
        )}
        <div className="my-4 h-px bg-(--vs-line)" />
        <p className="mb-3 text-[13px] text-subtle">Included in plan</p>
        <ul className="flex w-full flex-col gap-3">
          {otherFeatures.map((feature) => {
            const [name, detail] = splitFeature(feature.text);
            return (
              <li key={feature.text} className="flex items-start gap-2.5">
                <span className={cn("mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full", plan.recommended ? "bg-primary text-white" : plan.id === "scale" ? "bg-[#d42698] text-white" : "bg-heading/10 text-heading")}>
                  <Check className="h-2.5 w-2.5" strokeWidth={3.5} />
                </span>
                <span className="text-sm leading-5 text-subtle">
                  <span className="font-medium text-heading">{name}</span>
                  {detail && <> {detail}</>}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </article>
  );
}
