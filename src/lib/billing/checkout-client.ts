// The one way a buy button starts checkout. Asks our server for a checkout
// (it checks the session, Turnstile and rate limits, and picks the price),
// then opens the billing provider's overlay. Provider-specific code stays in
// the adapter (./paddle-js.ts); callers only see ok / error.
import type { BillingPeriod, CreditPackId, SubscriptionPlanId } from "@/lib/billing/catalog";
import type { CheckoutDescriptor, CheckoutErrorCode } from "@/lib/billing/types";
import { openPaddleCheckout } from "@/lib/billing/paddle-js";

export type CheckoutRequest =
  | { kind: "subscription"; planId: SubscriptionPlanId; period: BillingPeriod; turnstileToken?: string }
  | { kind: "credits"; packId: CreditPackId; turnstileToken?: string };

export type CheckoutResult = { ok: true } | { ok: false; error: string; code?: CheckoutErrorCode };

const GENERIC_ERROR = "Could not start checkout. Please try again.";

/**
 * Resolves once the checkout overlay is open (or with the reason it
 * couldn't be). The page doesn't navigate away while the overlay is up, so
 * callers should reset their loading state when this resolves.
 */
export async function startCheckout(request: CheckoutRequest, options: { onClose?: () => void } = {}): Promise<CheckoutResult> {
  const { kind, ...body } = request;
  const endpoint = kind === "subscription" ? "/api/checkout/subscription" : "/api/checkout/credits";

  let data: { checkout?: CheckoutDescriptor; error?: string; code?: CheckoutErrorCode };
  let ok: boolean;
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    ok = res.ok;
    data = await res.json().catch(() => ({}));
  } catch {
    return { ok: false, error: GENERIC_ERROR };
  }

  if (!ok || !data.checkout) {
    return { ok: false, error: data.error ?? GENERIC_ERROR, code: data.code };
  }

  try {
    await openCheckout(data.checkout, options.onClose);
  } catch (error) {
    console.error("[checkout] Couldn't open the checkout overlay:", error);
    return { ok: false, error: "Could not open checkout. Please try again." };
  }
  return { ok: true };
}

function openCheckout(checkout: CheckoutDescriptor, onClose?: () => void): Promise<void> {
  switch (checkout.provider) {
    case "paddle":
      return openPaddleCheckout(checkout, onClose);
  }
}
