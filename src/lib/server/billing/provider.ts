// The seam between Verlab and whichever payment provider is live. Routes and
// the sync logic (./sync.ts) only ever talk to BillingProvider and the
// normalized records below; everything provider-specific (API calls, price
// ids, webhook payload shapes, signature checks) lives in the adapter.
import "server-only";
import type { CatalogItem, BillingPeriod, SubscriptionPlanId } from "@/lib/billing/catalog";
import type { CheckoutDescriptor } from "@/lib/billing/types";
import { paddleProvider } from "@/lib/server/billing/paddle";

export type BillingProviderId = "paddle";

/**
 * Our own subscription vocabulary, written to profiles.subscription_status.
 * "canceling" means a cancellation is scheduled and access continues until
 * the paid period ends; "canceled" means access has ended. See
 * src/lib/subscription-status.ts for what each one grants.
 */
export type SubscriptionStatus = "active" | "trialing" | "past_due" | "paused" | "canceling" | "canceled";

/** Who a provider object belongs to, as far as the provider can tell us. */
export interface BillingOwnerRef {
  /** Our user id, stamped into checkout's custom data. Absent on some objects. */
  userId: string | null;
  subscriptionId: string | null;
  customerId: string | null;
}

export interface SubscriptionSnapshot extends BillingOwnerRef {
  provider: BillingProviderId;
  subscriptionId: string;
  status: SubscriptionStatus;
  /** null when the price isn't one we sell (logged by the caller). */
  plan: { planId: SubscriptionPlanId; period: BillingPeriod } | null;
  /** When the paid period ends, or when access ended for a canceled one. */
  currentPeriodEnd: string | null;
  /** When the provider last changed it, so an older event can't overwrite a newer one. */
  updatedAt: string;
}

/** Why money moved, in the words the admin uses. */
export type BillingReason = "new_subscription" | "renewal" | "credit_pack" | "other";

interface MoneyFields {
  /** What the customer paid, tax included, in `currency`. */
  amount: number;
  /** What reaches us after the provider's fee and tax, when known. */
  net: number | null;
  fee: number | null;
  currency: string;
}

export interface PaymentRecord extends BillingOwnerRef, MoneyFields {
  provider: BillingProviderId;
  transactionId: string;
  /** Each item we recognised, with its quantity. */
  items: { item: CatalogItem; quantity: number }[];
  /** Price ids on the transaction that aren't in our catalog. */
  unknownPriceIds: string[];
  reason: BillingReason;
  /** False for charges that aren't a purchase, e.g. a proration or a card update. */
  grantsCredits: boolean;
  occurredAt: string;
}

export interface FailedPaymentRecord extends BillingOwnerRef, MoneyFields {
  provider: BillingProviderId;
  transactionId: string;
  item: CatalogItem | null;
  reason: BillingReason;
  failureReason: string | null;
  attempts: number;
  occurredAt: string;
}

export interface RefundRecord extends BillingOwnerRef {
  provider: BillingProviderId;
  refundId: string;
  /** The payment being refunded. */
  transactionId: string;
  /** Refunded amount, positive, in `currency`. */
  amount: number;
  currency: string;
  occurredAt: string;
}

export interface BillingProvider {
  id: BillingProviderId;
  /** True once the server can call the provider's API (cancel, portal). */
  isApiConfigured(): boolean;
  /**
   * What the browser needs to open checkout for this item, or null when
   * checkout isn't configured for it yet (no client token or no price id).
   */
  buildCheckout(input: { item: CatalogItem; userId: string; email: string | null; successUrl: string }): CheckoutDescriptor | null;
  /** Whether a stored subscription id was created by this provider. */
  ownsSubscription(subscriptionId: string): boolean;
  /** Schedules the subscription to end when the paid period does. */
  cancelAtPeriodEnd(subscriptionId: string): Promise<SubscriptionSnapshot>;
  /** A short-lived link to the provider's customer portal (payment method, invoices). */
  createPortalUrl(customerId: string, subscriptionId: string | null): Promise<string>;
}

/** The provider every route uses. Swapping providers means swapping this. */
export function getBillingProvider(): BillingProvider {
  return paddleProvider;
}
