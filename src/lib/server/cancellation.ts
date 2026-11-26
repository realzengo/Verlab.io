// Backend for the in-app cancellation flow (Settings > Subscription > Cancel
// subscription), used by POST /api/billing/cancel. The cancellation itself
// goes through the billing provider so billing state stays authoritative
// there, and the result is synced onto the profile in the same request
// rather than waiting for the webhook. cancellation_feedback is our own
// record of why someone cancelled.
import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { getBillingProvider } from "@/lib/server/billing/provider";
import { applySubscription } from "@/lib/server/billing/sync";
import { capturePostHogEvent } from "@/lib/server/posthog";
import type { CancellationReason } from "@/lib/cancellation";

export { isCancellationReason } from "@/lib/cancellation";

const FEEDBACK_MAX = 2000;

function truncateFeedback(value: string | undefined | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, FEEDBACK_MAX) : null;
}

export class NoActiveSubscriptionError extends Error {
  constructor() {
    super("No active subscription to manage");
    this.name = "NoActiveSubscriptionError";
  }
}

/**
 * The profile's subscription was created by a billing provider we no longer
 * use, so it can't be cancelled from here. The route tells the user to
 * contact support.
 */
export class UnmanagedSubscriptionError extends Error {
  constructor() {
    super("This subscription can't be managed in the app");
    this.name = "UnmanagedSubscriptionError";
  }
}

export interface CancellationResult {
  effectiveDate: string | null;
}

/**
 * Schedules the subscription to cancel at the end of the current billing
 * period (access is kept through the period already paid for -- see
 * hasActiveSubscription()'s CANCELED_STATUSES handling), syncs the result
 * inline, and logs the exit-survey answer.
 */
export async function submitCancellation(
  userId: string,
  input: { reason: CancellationReason; reasonDetail?: string; additionalFeedback?: string }
): Promise<CancellationResult> {
  const admin = createAdminClient();
  const { data: profile } = await admin.from("profiles").select("subscription_id, plan").eq("id", userId).single();
  if (!profile?.subscription_id) {
    throw new NoActiveSubscriptionError();
  }

  const provider = getBillingProvider();
  if (!provider.ownsSubscription(profile.subscription_id)) {
    throw new UnmanagedSubscriptionError();
  }

  const snapshot = await provider.cancelAtPeriodEnd(profile.subscription_id);
  try {
    await applySubscription(admin, { ...snapshot, userId });
  } catch (error) {
    // The cancel itself went through; the subscription.updated webhook
    // writes the same state shortly, so don't tell the user it failed.
    console.error("[cancellation] Cancelled with the provider but couldn't sync the profile:", error);
  }

  await admin.from("cancellation_feedback").insert({
    user_id: userId,
    subscription_id: profile.subscription_id,
    plan: profile.plan,
    reason: input.reason,
    reason_detail: truncateFeedback(input.reasonDetail),
    additional_feedback: truncateFeedback(input.additionalFeedback),
    offer_shown: false,
    offer_accepted: false,
    free_days_granted: 0,
    outcome: "canceled",
  });

  await capturePostHogEvent({
    distinctId: userId,
    event: "subscription_canceled",
    properties: { reason: input.reason, provider: provider.id },
  });

  return { effectiveDate: snapshot.currentPeriodEnd };
}
