"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Clock } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { CancelSubscriptionDialog } from "@/components/settings/CancelSubscriptionDialog";
import { SettingsRow, SettingsSection, settingsButton } from "@/components/settings/SettingsSection";
import { CANCEL_BUTTON_LABEL } from "@/lib/cancellation";
import { CONTACT_EMAIL } from "@/lib/constants";
import { useResetOnPageRestore } from "@/lib/hooks/useResetOnPageRestore";

const PLAN_LABELS: Record<string, string> = { core: "Core", pro: "Pro", scale: "Scale" };

interface SubscriptionTabProps {
  plan: string;
  subscriptionStatus: string | null;
  subscriptionPeriod: string | null;
  currentPeriodEnd: string | null;
  /** What the next renewal charges before tax, in USD, when known. */
  renewalPriceUsd: number | null;
  /** Whether the billing provider's customer portal can be opened for this account. */
  canManageBilling: boolean;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

function formatUsd(amount: number): string {
  return amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  });
}

export function SubscriptionTab({
  plan,
  subscriptionStatus,
  subscriptionPeriod,
  currentPeriodEnd,
  renewalPriceUsd,
  canManageBilling,
}: SubscriptionTabProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [justCancelled, setJustCancelled] = useState(false);

  // "canceling" means a cancellation is scheduled and access continues until
  // the period ends; "canceled" means access has already ended (the plan
  // also reverts to "core" then). Once truly ended there's no active billing
  // left to manage, so it reads exactly like an account with no plan rather
  // than showing a stale cancellation date forever.
  const isEnding = subscriptionStatus === "canceling" || justCancelled;
  const hasEnded = subscriptionStatus === "canceled" || subscriptionStatus === "expired";
  const hasBilling = subscriptionStatus !== null && !hasEnded;

  useResetOnPageRestore(() => setLoading(false));

  async function openPortal() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/billing/portal", { method: "POST" });
      const data = await res.json();

      if (!res.ok || !data.url) {
        setError(data.error ?? "Could not open billing management");
        setLoading(false);
        return;
      }

      window.location.href = data.url;
    } catch {
      setError("Could not open billing management. Please try again.");
      setLoading(false);
    }
  }

  // `plan` alone isn't trustworthy here -- it defaults to "core" for an
  // account that's never subscribed, and keeps its last paid value after a
  // subscription lapses. hasBilling is the real signal, so a non-subscriber
  // reads as exactly that instead of "on the Core plan".
  const planName = PLAN_LABELS[plan] ?? plan;
  const isYearly = subscriptionPeriod === "yearly";
  const billedCopy = `Billed ${isYearly ? "yearly" : "monthly"}`;
  const statusCopy = !hasBilling
    ? "Pick a plan to start a subscription"
    : isEnding && currentPeriodEnd
      ? `Access ends ${formatDate(currentPeriodEnd)}`
      : currentPeriodEnd
        ? `${billedCopy}, renews ${formatDate(currentPeriodEnd)}`
        : billedCopy;

  const renewalCopy = !hasBilling
    ? "Paid plans renew automatically every month or year, at the price shown when you subscribe, until you cancel. You can cancel at any time on this page."
    : isEnding
      ? `Your ${planName} plan won't renew and you won't be charged again. You keep full access${currentPeriodEnd ? ` until ${formatDate(currentPeriodEnd)}` : " until the end of your billing period"}.`
      : `Your ${planName} plan renews automatically every ${isYearly ? "year" : "month"}${
          renewalPriceUsd !== null ? ` at ${formatUsd(renewalPriceUsd)} plus any applicable tax` : ""
        }${currentPeriodEnd ? `, next on ${formatDate(currentPeriodEnd)}` : ""}, until you cancel. Cancel at any time here and you keep access until the end of the period you've paid for.`;

  return (
    <div className="flex flex-col gap-10">
      <SettingsSection title="Subscription" description="Your plan, renewal date and billing">
        <SettingsRow
          label={
            <>
              {hasBilling ? `${planName} plan` : "No paid plan"}
              {isEnding && (
                <Badge variant="warning">
                  <Clock className="h-3 w-3" />
                  Ending soon
                </Badge>
              )}
            </>
          }
          description={statusCopy}
          control={
            !hasBilling ? (
              <Link href="/pricing" className={settingsButton("primary")}>
                View plans
              </Link>
            ) : canManageBilling ? (
              <button type="button" disabled={loading} onClick={openPortal} className={settingsButton()}>
                {loading ? "Opening…" : "Manage billing"}
                {!loading && <ArrowUpRight className="h-4 w-4 text-subtle" strokeWidth={1.75} />}
              </button>
            ) : null
          }
        />

        {hasBilling && !isEnding && (
          <SettingsRow
            label={CANCEL_BUTTON_LABEL}
            description="Cancel at any time. You'll keep access until the end of the current billing period"
            control={
              <button type="button" disabled={loading} onClick={() => setCancelOpen(true)} className={settingsButton("danger")}>
                {CANCEL_BUTTON_LABEL}
              </button>
            }
          />
        )}
      </SettingsSection>

      {error && <p className="-mt-6 text-sm text-danger">{error}</p>}
      {justCancelled && (
        <p className="-mt-6 text-sm text-body">
          Your subscription is cancelled. You keep full access
          {currentPeriodEnd ? ` until ${formatDate(currentPeriodEnd)}` : " until the end of your billing period"}, and you
          won&apos;t be charged again.
        </p>
      )}

      <SettingsSection title="Billing terms" description="How renewals, refunds and billing support work">
        <SettingsRow label="Automatic renewal" description={renewalCopy} />
        <SettingsRow
          label="14-day refunds"
          description="You can ask for a full refund within 14 days of any payment, including renewals and credit top-ups."
          control={
            <Link href="/legal/refunds" className={settingsButton()}>
              Refund policy
            </Link>
          }
        />
        <SettingsRow
          label="Billing support"
          description={
            <>
              Questions about a charge, an invoice or a refund? Email{" "}
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="font-medium text-heading underline decoration-heading/25 underline-offset-[3px] transition-colors hover:decoration-heading"
              >
                {CONTACT_EMAIL}
              </a>
              .
            </>
          }
          control={
            <Link href="/contact" className={settingsButton()}>
              Contact us
            </Link>
          }
        />
      </SettingsSection>

      <CancelSubscriptionDialog
        isOpen={cancelOpen}
        onClose={() => setCancelOpen(false)}
        accessEndsLabel={currentPeriodEnd ? formatDate(currentPeriodEnd) : null}
        onCancelled={() => {
          setCancelOpen(false);
          setJustCancelled(true);
          router.refresh();
        }}
      />
    </div>
  );
}
