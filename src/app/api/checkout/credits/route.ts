import { NextRequest, NextResponse, after } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isCreditPackId } from "@/lib/billing/catalog";
import { getBillingProvider } from "@/lib/server/billing/provider";
import { capturePostHogEvent } from "@/lib/server/posthog";
import { hasActiveSubscription } from "@/lib/subscription-status";
import { guardCheckout } from "@/lib/server/abuse-guards";

/** Starts a credit-pack checkout. Same contract as /api/checkout/subscription. */
export async function POST(request: NextRequest): Promise<NextResponse> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  // Top-ups are extra credits on top of a plan, not a standalone purchase --
  // someone with no subscription (or a fully lapsed one) has no plan for
  // extra credits to sit on top of, so send them to subscribe first instead
  // of letting them buy a pack that has nothing to attach to.
  const { data: profile } = await supabase
    .from("profiles")
    .select("subscription_status, subscription_current_period_end")
    .eq("id", user.id)
    .single();

  if (!hasActiveSubscription(profile)) {
    return NextResponse.json({ error: "An active subscription is required to top up credits.", code: "no_active_subscription" }, { status: 403 });
  }

  let body: { packId?: string; turnstileToken?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { packId } = body;
  if (!isCreditPackId(packId)) {
    return NextResponse.json({ error: "Invalid packId" }, { status: 400 });
  }

  // Confirmed email, rate limits and the Turnstile check (abuse-guards.ts).
  const blocked = await guardCheckout({ request, user, turnstileToken: body.turnstileToken });
  if (blocked) return blocked;

  const checkout = getBillingProvider().buildCheckout({
    item: { kind: "credits", packId },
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

  after(() => capturePostHogEvent({ distinctId: user.id, event: "checkout_started", properties: { kind: "credits", packId } }));
  return NextResponse.json({ checkout });
}
