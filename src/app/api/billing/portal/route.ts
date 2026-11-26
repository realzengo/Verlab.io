import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getBillingProvider } from "@/lib/server/billing/provider";

/**
 * Opens the billing provider's customer portal (payment method, invoices,
 * billing details) for the signed-in user. Sessions are short-lived, so a
 * fresh one is created on every click rather than stored.
 */
export async function POST(): Promise<NextResponse> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("billing_customer_id, subscription_id")
    .eq("id", user.id)
    .single();

  const provider = getBillingProvider();
  if (!profile?.billing_customer_id) {
    return NextResponse.json({ error: "No billing account yet" }, { status: 404 });
  }
  if (!provider.isApiConfigured()) {
    return NextResponse.json({ error: "Billing management is temporarily unavailable. Please try again soon." }, { status: 503 });
  }

  const subscriptionId =
    profile.subscription_id && provider.ownsSubscription(profile.subscription_id) ? profile.subscription_id : null;

  try {
    const url = await provider.createPortalUrl(profile.billing_customer_id, subscriptionId);
    return NextResponse.json({ url });
  } catch (error) {
    console.error("[billing/portal] Failed:", error);
    return NextResponse.json({ error: "Could not open billing management. Please try again." }, { status: 500 });
  }
}
