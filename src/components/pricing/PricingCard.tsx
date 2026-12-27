import NumberFlow from "@number-flow/react";
import { AlertTriangle, Check, Clock, Sparkle, X } from "lucide-react";
import type { PricingFrequency, PricingPlan } from "@/lib/types";
import { Badge } from "@/components/ui/Badge";
import { TOOL_CREDIT_COSTS, getImageGenerationCost, getVideoGenerationCost } from "@/lib/config/pricing";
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
  "inline-flex h-6 items-center gap-1 rounded-full bg-black/[0.18] pl-1.5 pr-2.5 text-xs font-semibold text-white shadow-[inset_0_-2px_4px_rgba(255,255,255,0.12),inset_0_2px_4px_rgba(255,255,255,0.12)]";

// "AI Script Writer (Generate & edit scripts)": what you get, then the detail
// in a quieter tone.
function splitFeature(text: string): [string, string | null] {
  const match = /^(.*?)\s*\((.+)\)\s*$/.exec(text);
  return match ? [match[1], match[2]] : [text, null];
}

// "20 Niche Bends" and "Unlimited Niche Bends" are the same tool.
const toolName = (text: string) => splitFeature(text)[0].replace(/^([\d,]+|Unlimited)\s+/i, "").toLowerCase();

/** Tools the other plans list and this one doesn't, by name. */
function missingFrom(plan: PricingPlan, plans: PricingPlan[]): string[] {
  const own = new Set(plan.features.map((feature) => toolName(feature.text)));
  const missing = new Map<string, string>();
  for (const other of plans) {
    for (const feature of other.features) {
      const key = toolName(feature.text);
      if (!CREDITS_FEATURE.test(feature.text) && !own.has(key)) missing.set(key, splitFeature(feature.text)[0]);
    }
  }
  return [...missing.values()];
}

// What the credits buy if they all go to one thing, at the prices the tools
// really charge (lib/config/pricing.ts), so the figures follow any change there.
const CREDIT_USES = [
  { unit: "images", detail: "Nano Banana 2", cost: getImageGenerationCost({ model: "Nano Banana 2", resolution: "1K", quality: "auto", outputs: 1, hasReferenceImage: false }) },
  { unit: "videos", detail: "Grok Imagine, 6s", cost: getVideoGenerationCost({ model: "Grok Imagine", durationSeconds: 6, outputs: 1, resolution: "720p" }) },
  { unit: "scripts", detail: "AI Script Writer", cost: TOOL_CREDIT_COSTS.script.generation },
];

function yearlySavePercent(plan: PricingPlan): number {
  if (plan.monthlyOnly || plan.price.monthly === 0) return 0;
  return Math.round(((plan.price.monthly * 12 - plan.price.yearly) / (plan.price.monthly * 12)) * 100);
}

export function PricingCard({
  plan,
  plans,
  frequency,
  onSelect,
  ctaHref,
  compact = false,
  isCurrentPlan = false,
  subscriptionStatus = null,
}: {
  plan: PricingPlan;
  /** Every plan on show: lets a card cross out the tools only the others have. */
  plans?: PricingPlan[];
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
  const tone = plan.recommended ? "text-[#0f6ae0] dark:text-[#5fa8ff]" : plan.id === "scale" ? "text-[#94620a] dark:text-[#f2c14e]" : "text-heading";
  const mark = plan.recommended ? "bg-[#1673e6] text-white" : plan.id === "scale" ? "plan-gold text-white" : "bg-heading text-(--vs-panel)";
  const yearlyUnavailable = plan.monthlyOnly && frequency === "yearly";
  const isYearly = frequency === "yearly";
  const price = isYearly ? Math.round(plan.price.yearly / 12) : plan.price.monthly;
  const savePercent = isYearly ? yearlySavePercent(plan) : 0;
  const saved = plan.price.monthly * 12 - plan.price.yearly;
  const features = featuresFor(plan, isYearly);

  const ctaClassName =
    "flex h-11 w-full items-center justify-center gap-2.5 rounded-[12px] bg-white text-center text-sm font-semibold text-[#1a1a1a] shadow-[0_4px_16px_rgba(0,0,0,0.12),inset_-1px_-2px_6px_rgba(0,0,0,0.2)] outline-none transition-[transform,background-color] duration-200 hover:bg-[#f3f5fa] focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black/40 active:scale-[0.98] disabled:pointer-events-none disabled:bg-white/25 disabled:text-white disabled:shadow-none";
  const savePill = savePercent > 0 && (
    <span className="plan-save inline-flex h-5 items-center gap-1.5 whitespace-nowrap rounded-full px-2 text-xs font-semibold leading-none text-white">
      −{savePercent}% <span aria-hidden>·</span> Save ${saved}
    </span>
  );

  const credit = features[0] && CREDITS_FEATURE.test(features[0].text) ? splitFeature(features[0].text) : null;
  const included = credit ? features.slice(1) : features;
  const missing = plans ? missingFrom(plan, plans) : [];
  const credits = (plan.creditsPerPeriod ?? 0) * (isYearly ? 12 : 1);
  const isMaker = (text: string) => /^AI /.test(text);
  const groups = [
    { title: "Create with AI", rows: included.filter((f) => isMaker(f.text)), out: missing.filter(isMaker) },
    { title: "Research and connect", rows: included.filter((f) => !isMaker(f.text)), out: missing.filter((name) => !isMaker(name)) },
  ].filter((group) => group.rows.length + group.out.length > 0);

  return (
    <article className={cn("relative isolate flex h-full w-full flex-col rounded-[32px] p-2 text-left", !compact && "min-w-0", !plan.recommended && "shadow-[inset_0_0_0_1px_var(--vs-line-soft)]")}>
      {/* The recommended plan is the one with a frame: light running round it. */}
      {plan.recommended && (
        <>
          <span aria-hidden className="vs-neon vs-neon-tall absolute inset-0 -z-10 overflow-hidden rounded-[inherit]" />
          <span aria-hidden className="absolute inset-[2px] -z-10 rounded-[30px] bg-(--vs-panel)" />
        </>
      )}
      <div className={cn("plan-head flex min-h-[228px] flex-col rounded-[24px] p-4", headClass(plan))}>
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <h2 className="text-inherit! text-[36px] font-medium leading-10 tracking-[-0.035em]">{plan.name}</h2>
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
              <span className={cn(HEAD_CHIP, "pl-2.5")}>Current Plan</span>
            )
          ) : (
            plan.recommended && (
              <span className={HEAD_CHIP}>
                <Sparkle className="h-3.5 w-3.5 fill-current" /> Most Popular
              </span>
            )
          )}
        </div>
        <p className="mt-1 max-w-[300px] text-sm font-medium leading-5 text-white/85">{plan.info}</p>

        <div className="mt-auto pt-5">
          {yearlyUnavailable ? (
            <p className="mb-3 text-[13px] text-white/85">Not available on yearly billing</p>
          ) : (
            <div className="mb-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
              {savePercent > 0 && (
                <s className="text-[36px] font-medium leading-10 tracking-[-0.035em] text-white/55 decoration-2">${plan.price.monthly}</s>
              )}
              <span className="text-[36px] font-medium leading-10 tracking-[-0.035em]">
                $<NumberFlow value={price} />
              </span>
              <span className="text-sm font-medium leading-5 text-white/85">
                {isYearly ? `/mo, billed $${plan.price.yearly} yearly` : "/mo, billed monthly"}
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
              {savePill}
            </a>
          ) : (
            <button type="button" onClick={() => onSelect?.(plan)} className={ctaClassName}>
              {plan.cta}
              {savePill}
            </button>
          )}
        </div>
      </div>

      {credit && (
        <div className="px-4 pb-4 pt-5">
          <p className="flex items-center gap-2.5 text-[15px] leading-5">
            <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full", mark)}>
              <Sparkle className="h-3 w-3 fill-current" strokeWidth={0} />
            </span>
            <span className={cn("font-semibold", tone)}>
              {credits > 0 ? `${credits.toLocaleString("en-US")} credits` : credit[0]}
              {credits > 0 && <span className="font-normal text-subtle"> / {isYearly ? "year, up front" : "month"}</span>}
            </span>
          </p>
          {credits > 0 && (
            <ul className={cn("ml-[9px] pt-1.5", tone)}>
              {CREDIT_USES.map((use, index) => (
                <li key={use.unit} className="relative flex h-8 items-center pl-[21px] text-sm">
                  {/* The branch from the credits down to this line. */}
                  <span aria-hidden className={cn("absolute left-0 w-2.5 rounded-bl-[6px] border-b-[1.5px] border-l-[1.5px] border-current opacity-45", index ? "-top-4 h-8" : "-top-1.5 h-[22px]")} />
                  <span className="truncate text-subtle">
                    <span className="text-heading">
                      {index > 0 && "or "}
                      {Math.floor(credits / use.cost).toLocaleString("en-US")} {use.unit}
                    </span>{" "}
                    {use.detail}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {groups.map((group) => (
        <div key={group.title} className="mx-4 border-t border-(--vs-line-soft) py-4">
          <p className="mb-2.5 text-sm leading-5 text-subtle">{group.title}</p>
          <ul className="flex w-full flex-col gap-3">
            {group.rows.map((feature) => {
              const [name, detail] = splitFeature(feature.text);
              return (
                <li key={feature.text} className="flex items-start gap-2.5">
                  <span className={cn("mt-px flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full", mark)}>
                    <Check className="h-2.5 w-2.5" strokeWidth={4} />
                  </span>
                  <span className="min-w-0 text-sm leading-5">
                    <span className="block font-medium text-heading">{name}</span>
                    {detail && <span className="block text-[13px] leading-[18px] text-subtle">{detail}</span>}
                  </span>
                </li>
              );
            })}
            {group.out.map((name) => (
              <li key={name} className="flex items-start gap-2.5 text-sm leading-5 text-subtle">
                <span className="mt-px flex h-[18px] w-[18px] shrink-0 items-center justify-center">
                  <X className="h-3.5 w-3.5" strokeWidth={2} aria-label="Not included" />
                </span>
                {name}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </article>
  );
}
