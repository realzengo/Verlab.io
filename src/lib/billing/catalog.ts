// What Verlab sells, independent of the payment provider: the three plans,
// the two billing periods and the credit packs, with the credits each one
// grants. The provider adapter (src/lib/server/billing/paddle.ts) maps its
// own price ids onto these; nothing here knows which provider is live.
//
// Pure and dependency-free, so it's safe in the browser bundle too.

export type SubscriptionPlanId = "core" | "pro" | "scale";
export type BillingPeriod = "monthly" | "yearly";
export type CreditPackId = "500" | "1000" | "3000" | "10000";

export const SUBSCRIPTION_PLAN_IDS: readonly SubscriptionPlanId[] = ["core", "pro", "scale"];
export const CREDIT_PACK_IDS: readonly CreditPackId[] = ["500", "1000", "3000", "10000"];

export const PLAN_LABELS: Record<SubscriptionPlanId, string> = { core: "Core", pro: "Pro", scale: "Scale" };

/** Credits granted per monthly charge. A yearly charge grants 12x up front. */
const MONTHLY_CREDITS: Record<SubscriptionPlanId, number> = {
  core: 1250,
  pro: 2600,
  scale: 5900,
};

// Mirrors src/components/TopUpModal.tsx's PACKS array. The client sends only
// a packId, never raw credit or price numbers: this table is what the server
// trusts when granting credits.
export const CREDIT_PACKS: Record<CreditPackId, { credits: number; priceUsd: number }> = {
  "500": { credits: 500, priceUsd: 8 },
  "1000": { credits: 1000, priceUsd: 15 },
  "3000": { credits: 3000, priceUsd: 39 },
  "10000": { credits: 10000, priceUsd: 119 },
};

export function isSubscriptionPlanId(value: unknown): value is SubscriptionPlanId {
  return typeof value === "string" && (SUBSCRIPTION_PLAN_IDS as readonly string[]).includes(value);
}

export function isBillingPeriod(value: unknown): value is BillingPeriod {
  return value === "monthly" || value === "yearly";
}

export function isCreditPackId(value: unknown): value is CreditPackId {
  return typeof value === "string" && (CREDIT_PACK_IDS as readonly string[]).includes(value);
}

export function creditsPerPeriod(planId: SubscriptionPlanId, period: BillingPeriod): number {
  return period === "yearly" ? MONTHLY_CREDITS[planId] * 12 : MONTHLY_CREDITS[planId];
}

/** One thing a checkout can sell. */
export type CatalogItem =
  | { kind: "subscription"; planId: SubscriptionPlanId; period: BillingPeriod }
  | { kind: "credits"; packId: CreditPackId };

export function creditsForItem(item: CatalogItem): number {
  return item.kind === "subscription" ? creditsPerPeriod(item.planId, item.period) : CREDIT_PACKS[item.packId].credits;
}

export function labelForItem(item: CatalogItem): string {
  return item.kind === "subscription"
    ? `${PLAN_LABELS[item.planId]} (${item.period})`
    : `${CREDIT_PACKS[item.packId].credits.toLocaleString("en-US")} credits`;
}
