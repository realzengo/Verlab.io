import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCachedPlanDefinitions } from "@/lib/server/admin-queries";
import { SubscriptionTab } from "@/components/settings/SubscriptionTab";

export const dynamic = "force-dynamic";

export default async function SubscriptionSettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [{ data: profile }, plans] = await Promise.all([
    supabase
      .from("profiles")
      .select("plan, subscription_status, subscription_period, subscription_current_period_end, billing_customer_id")
      .eq("id", user.id)
      .single(),
    getCachedPlanDefinitions().catch(() => []),
  ]);

  // The renewal disclosure quotes the plan's list price. Pricing is
  // admin-editable, so this reads the same live plan_definitions the pricing
  // page shows rather than a hard-coded figure.
  const plan = plans.find((p) => p.id === profile?.plan);
  const renewalPriceUsd = plan ? (profile?.subscription_period === "yearly" ? plan.price.yearly : plan.price.monthly) : null;

  return (
    <SubscriptionTab
      plan={profile?.plan ?? "core"}
      subscriptionStatus={profile?.subscription_status ?? null}
      subscriptionPeriod={profile?.subscription_period ?? null}
      currentPeriodEnd={profile?.subscription_current_period_end ?? null}
      renewalPriceUsd={renewalPriceUsd || null}
      canManageBilling={Boolean(profile?.billing_customer_id)}
    />
  );
}
