// Applies normalized billing records (./provider.ts) to our own tables:
// profiles' subscription columns, credit grants and clawbacks, and the
// billing_transactions ledger the admin reads. Provider-agnostic: the
// webhook route normalizes first, then calls these.
//
// Every function is safe to run more than once for the same object:
// providers redeliver, and a failed delivery is retried.
import "server-only";
import type { createAdminClient } from "@/lib/supabase/admin";
import { grantCredits, deductCredits, getUserCredits } from "@/lib/server/credits";
import { capturePostHogEvent } from "@/lib/server/posthog";
import { hasActiveSubscription } from "@/lib/subscription-status";
import { creditsForItem, labelForItem, type CatalogItem } from "@/lib/billing/catalog";
import type {
  BillingOwnerRef,
  FailedPaymentRecord,
  PaymentRecord,
  RefundRecord,
  SubscriptionSnapshot,
} from "@/lib/server/billing/provider";

type AdminClient = ReturnType<typeof createAdminClient>;

/** Thrown when an object can't be tied to a Verlab account. The webhook reports it. */
export class UnattributedBillingObjectError extends Error {
  constructor(what: string) {
    super(`${what} has no Verlab user`);
    this.name = "UnattributedBillingObjectError";
  }
}

/**
 * Who an object belongs to: the user id checkout stamped into custom data
 * first, then the profile holding that subscription, then the profile
 * holding that provider customer.
 */
async function resolveUserId(admin: AdminClient, ref: BillingOwnerRef): Promise<string | null> {
  if (ref.userId) return ref.userId;
  if (ref.subscriptionId) {
    const { data } = await admin.from("profiles").select("id").eq("subscription_id", ref.subscriptionId).maybeSingle();
    if (data?.id) return data.id as string;
  }
  if (ref.customerId) {
    const { data } = await admin.from("profiles").select("id").eq("billing_customer_id", ref.customerId).limit(1).maybeSingle();
    if (data?.id) return data.id as string;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Subscriptions
// ---------------------------------------------------------------------------

/**
 * Writes a subscription's state onto its owner's profile. Two guards, since
 * providers don't promise delivery order:
 *   - an event older than the last one applied for the same subscription is
 *     dropped (subscription_synced_at);
 *   - a subscription that has ended can't overwrite a different one the
 *     profile now holds and is still live (someone who switched plans by
 *     buying a new one).
 */
export async function applySubscription(admin: AdminClient, snap: SubscriptionSnapshot): Promise<void> {
  const userId = await resolveUserId(admin, snap);
  if (!userId) throw new UnattributedBillingObjectError(`Subscription ${snap.subscriptionId}`);

  const { data: profile, error } = await admin
    .from("profiles")
    .select("subscription_id, subscription_status, subscription_current_period_end, subscription_synced_at")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!profile) throw new UnattributedBillingObjectError(`Subscription ${snap.subscriptionId} (profile ${userId} missing)`);

  const sameSubscription = profile.subscription_id === snap.subscriptionId;
  if (sameSubscription && profile.subscription_synced_at && Date.parse(profile.subscription_synced_at) > Date.parse(snap.updatedAt)) {
    return;
  }
  const incomingLive = snap.status !== "canceled" && snap.status !== "paused";
  if (!sameSubscription && !incomingLive && profile.subscription_id && hasActiveSubscription(profile)) {
    return;
  }

  const updates: Record<string, unknown> = {
    subscription_id: snap.subscriptionId,
    subscription_status: snap.status,
    subscription_current_period_end: snap.currentPeriodEnd,
    subscription_synced_at: snap.updatedAt,
  };
  if (snap.customerId) updates.billing_customer_id = snap.customerId;

  if (snap.status === "canceled") {
    // Access has ended: back to the base plan, as before.
    updates.plan = "core";
    updates.plan_set_by = "system";
  } else if (snap.plan) {
    updates.plan = snap.plan.planId;
    updates.plan_set_by = "system";
    updates.subscription_period = snap.plan.period;
  } else {
    console.error(`[billing] subscription ${snap.subscriptionId}: price isn't in the catalog; plan left unchanged`);
  }

  const { error: updateError } = await admin.from("profiles").update(updates).eq("id", userId);
  if (updateError) throw new Error(updateError.message);
}

// ---------------------------------------------------------------------------
// Payments
// ---------------------------------------------------------------------------

function primaryItem(items: { item: CatalogItem }[]): CatalogItem | null {
  return items.find(({ item }) => item.kind === "subscription")?.item ?? items[0]?.item ?? null;
}

function itemColumns(item: CatalogItem | null) {
  return {
    plan: item?.kind === "subscription" ? item.planId : null,
    period: item?.kind === "subscription" ? item.period : null,
    pack: item?.kind === "credits" ? item.packId : null,
    item_label: item ? labelForItem(item) : null,
  };
}

/**
 * Records a completed payment and grants its credits: a subscription's
 * period (first charge or renewal) or a one-time credit pack.
 *
 * Insert-before-grant: the ledger row is unique on (provider, kind,
 * object_id), so a redelivery hits the unique violation and stops before
 * granting twice. If the grant itself fails, the row is removed again so the
 * provider's retry can grant it.
 */
export async function recordPayment(admin: AdminClient, payment: PaymentRecord): Promise<void> {
  const userId = await resolveUserId(admin, payment);
  if (payment.unknownPriceIds.length > 0) {
    console.error(`[billing] transaction ${payment.transactionId}: prices not in the catalog: ${payment.unknownPriceIds.join(", ")}`);
  }

  const credits =
    userId && payment.grantsCredits
      ? payment.items.reduce((sum, { item, quantity }) => sum + creditsForItem(item) * quantity, 0)
      : 0;
  const item = primaryItem(payment.items);

  const { error: insertError } = await admin.from("billing_transactions").insert({
    provider: payment.provider,
    kind: "payment",
    object_id: payment.transactionId,
    transaction_id: payment.transactionId,
    user_id: userId,
    subscription_id: payment.subscriptionId,
    customer_id: payment.customerId,
    ...itemColumns(item),
    reason: payment.reason,
    amount: payment.amount,
    net: payment.net,
    fee: payment.fee,
    currency: payment.currency,
    credits,
    occurred_at: payment.occurredAt,
  });
  if (insertError) {
    if (insertError.code === "23505") return;
    throw new Error(insertError.message);
  }

  if (userId && payment.customerId) {
    // So "Manage billing" works even if the subscription event lands later.
    await admin.from("profiles").update({ billing_customer_id: payment.customerId }).eq("id", userId).is("billing_customer_id", null);
  }

  if (!userId) throw new UnattributedBillingObjectError(`Transaction ${payment.transactionId}`);
  if (credits <= 0) return;

  const feature = item?.kind === "credits" ? "Credit top-up" : "Subscription credits";
  try {
    await grantCredits(userId, credits, feature, `${payment.provider}.transaction.${payment.transactionId}`);
  } catch (error) {
    await admin
      .from("billing_transactions")
      .delete()
      .eq("provider", payment.provider)
      .eq("kind", "payment")
      .eq("object_id", payment.transactionId);
    throw error;
  }

  await capturePostHogEvent({
    distinctId: userId,
    event: "purchase_completed",
    properties: { kind: item?.kind ?? "unknown", reason: payment.reason, credits, provider: payment.provider },
  });
}

/**
 * Records a failed charge for the admin's Failed payments table. One row per
 * transaction, updated with each new attempt. The provider emails the
 * customer about it; we don't.
 */
export async function recordFailedPayment(admin: AdminClient, failure: FailedPaymentRecord): Promise<void> {
  const userId = await resolveUserId(admin, failure);
  const { error } = await admin.from("billing_transactions").upsert(
    {
      provider: failure.provider,
      kind: "failed",
      object_id: failure.transactionId,
      transaction_id: failure.transactionId,
      user_id: userId,
      subscription_id: failure.subscriptionId,
      customer_id: failure.customerId,
      ...itemColumns(failure.item),
      reason: failure.reason,
      amount: failure.amount,
      net: null,
      fee: null,
      currency: failure.currency,
      credits: 0,
      failure_reason: failure.failureReason,
      attempts: failure.attempts,
      occurred_at: failure.occurredAt,
    },
    { onConflict: "provider,kind,object_id" },
  );
  if (error) throw new Error(error.message);
}

// ---------------------------------------------------------------------------
// Refunds
// ---------------------------------------------------------------------------

/**
 * Records an approved refund or chargeback and claws back the share of the
 * refunded payment's credits (the Refund Policy says credits from a refunded
 * payment may be removed). Uses this refund's own amount, never a running
 * total, so two partial refunds don't claw twice. Floored at the current
 * balance, so a refund on credits already spent takes what's left instead
 * of failing.
 */
export async function recordRefund(admin: AdminClient, refund: RefundRecord): Promise<void> {
  const { data: payment } = await admin
    .from("billing_transactions")
    .select("user_id, credits, amount, plan, period, pack, item_label, reason")
    .eq("provider", refund.provider)
    .eq("kind", "payment")
    .eq("object_id", refund.transactionId)
    .maybeSingle();

  const userId = (payment?.user_id as string | null) ?? (await resolveUserId(admin, refund));

  let clawback = 0;
  if (userId && payment && payment.credits > 0) {
    const paid = Number(payment.amount);
    const fraction = paid > 0 ? Math.min(1, Math.max(0, refund.amount / paid)) : 1;
    const wanted = Math.round(payment.credits * fraction);
    clawback = Math.min(wanted, Math.max(0, await getUserCredits(userId)));
  }

  const { error: insertError } = await admin.from("billing_transactions").insert({
    provider: refund.provider,
    kind: "refund",
    object_id: refund.refundId,
    transaction_id: refund.transactionId,
    user_id: userId,
    subscription_id: refund.subscriptionId,
    customer_id: refund.customerId,
    plan: payment?.plan ?? null,
    period: payment?.period ?? null,
    pack: payment?.pack ?? null,
    item_label: payment?.item_label ?? null,
    reason: payment?.reason ?? "other",
    amount: -refund.amount,
    currency: refund.currency,
    credits: -clawback,
    occurred_at: refund.occurredAt,
  });
  if (insertError) {
    if (insertError.code === "23505") return;
    throw new Error(insertError.message);
  }

  if (clawback <= 0 || !userId) return;
  try {
    await deductCredits(userId, clawback, "Refund clawback", `${refund.provider}.refund.${refund.refundId}`);
  } catch (error) {
    await admin
      .from("billing_transactions")
      .delete()
      .eq("provider", refund.provider)
      .eq("kind", "refund")
      .eq("object_id", refund.refundId);
    throw error;
  }
}
