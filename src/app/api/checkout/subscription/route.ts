import { NextRequest, NextResponse, after } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isBillingPeriod, isSubscriptionPlanId } from "@/lib/billing/catalog";
import { getBillingProvider } from "@/lib/server/billing/provider";
import { capturePostHogEvent } from "@/lib/server/posthog";
import { guardCheckout } from "@/lib/server/abuse-guards";

/**
 * Starts a subscription checkout. Returns a checkout descriptor the browser
 * opens as the provider's overlay (src/lib/billing/checkout-client.ts); the
 * server picks the price and stamps the user id, never the client.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  let body: { planId?: string; period?: string; turnstileToken?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { planId, period } = body;
  if (!isSubscriptionPlanId(planId)) {
    return NextResponse.json({ error: "Invalid planId" }, { status: 400 });
  }
  if (!isBillingPeriod(period)) {
    return NextResponse.json({ error: "Invalid period" }, { status: 400 });
  }

  // Confirmed email, rate limits and the Turnstile check (abuse-guards.ts).
  const blocked = await guardCheckout({ request, user, turnstileToken: body.turnstileToken });
  if (blocked) return blocked;

  const checkout = getBillingProvider().buildCheckout({
    item: { kind: "subscription", planId, period },
    userId: user.id,
    email: user.email ?? null,
    successUrl: new URL("/checkout/success", request.nextUrl.origin).toString(),
  });
  if (!checkout) {
    return NextResponse.json(
      { error: "Checkout is temporarily unavailable. Please try again soon.", code: "billing_unavailable" },
      { status: 503 },
    );
  }

  after(() => capturePostHogEvent({ distinctId: user.id, event: "checkout_started", properties: { kind: "subscription", planId, period } }));
  return NextResponse.json({ checkout });
}
