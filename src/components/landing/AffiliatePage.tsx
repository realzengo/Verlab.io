"use client";

import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  BarChart3,
  Check,
  Clock,
  Percent,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { PageShell } from "@/components/landing/site/PageShell";
import { ApplyArt, EarnArt, ShareArt } from "@/components/landing/AffiliateStepArt";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Accordion } from "@/components/ui/Accordion";
import { EMAIL_MAX } from "@/lib/validation";

const STAT_CHIPS = [
  { label: "30% recurring commission", icon: Percent },
  { label: "90-day cookie window", icon: Clock },
  { label: "$50 minimum payout", icon: Wallet },
];

const STEPS = [
  {
    title: "Apply",
    description: "Tell us where you'll share Verlab. Applications are reviewed within a day.",
    art: ApplyArt,
  },
  {
    title: "Share your link",
    description: "Drop your unique referral link in videos, bios, or posts.",
    art: ShareArt,
  },
  {
    title: "Earn every month",
    description: "Get 30% of every payment your referrals make, for as long as they stay subscribed.",
    art: EarnArt,
  },
];

const BENEFITS = [
  {
    title: "Recurring, not one-time",
    description: "Commissions renew every billing cycle your referral stays subscribed, not a single flat bounty.",
    icon: TrendingUp,
  },
  {
    title: "Real-time dashboard",
    description: "Track clicks, signups, and earnings live from your own affiliate dashboard.",
    icon: BarChart3,
  },
  {
    title: "90-day cookie window",
    description: "Get credit for referrals even if they subscribe weeks after clicking your link.",
    icon: Clock,
  },
  {
    title: "Fast, reliable payouts",
    description: "Automatic monthly payouts once your unpaid balance clears the $50 minimum.",
    icon: Wallet,
  },
];

const FAQ_ITEMS = [
  {
    id: "affiliate-earn",
    trigger: "How much can I earn?",
    content:
      "30% recurring commission on every paid plan your referral stays on, with no cap on how many creators you refer.",
  },
  {
    id: "affiliate-payout",
    trigger: "When do I get paid?",
    content: "Payouts run monthly once your unpaid balance passes the $50 minimum.",
  },
  {
    id: "affiliate-cookie",
    trigger: "How long does the cookie last?",
    content: "90 days. If someone clicks your link and subscribes within 90 days, you get the credit.",
  },
  {
    id: "affiliate-who",
    trigger: "Who can apply?",
    content: "Any creator or educator with an audience relevant to faceless content, video editing, or social growth.",
  },
  {
    id: "affiliate-cost",
    trigger: "Is there a cost to join?",
    content: "No. There's no fee to join the Verlab affiliate program.",
  },
];

function WaitlistForm() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!email) return;

    setSubmitting(true);
    setError(null);

    const res = await fetch("/api/affiliates/waitlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });

    setSubmitting(false);

    if (!res.ok) {
      setError("Something went wrong. Try again.");
      return;
    }

    setSubmitted(true);
  }

  if (submitted) {
    return (
      <div className="mx-auto flex max-w-md items-center justify-center gap-2 rounded-[14px] bg-white px-5 py-3.5 text-[15px] font-semibold text-heading">
        <Check className="h-4 w-4 shrink-0 text-primary" />
        You&rsquo;re on the list. We&rsquo;ll be in touch.
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto flex max-w-md flex-col gap-3">
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          type="email"
          required
          maxLength={EMAIL_MAX}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email address"
          aria-label="Email address"
          className="h-12 w-full shrink-0 appearance-none rounded-xl bg-white px-4 text-base sm:w-auto sm:min-w-0 sm:flex-1 sm:shrink sm:text-sm text-heading placeholder:text-[#6b7280] focus:outline-none focus:ring-2 focus:ring-primary"
        />
        <Button type="submit" icon={ArrowRight} iconPosition="right" size="lg" disabled={submitting} className="shrink-0">
          {submitting ? "Joining…" : "Join Waitlist"}
        </Button>
      </div>
      {error && <p role="alert" className="text-sm text-[#ff9aae]">{error}</p>}
    </form>
  );
}

export function AffiliatePage() {
  return (
    <PageShell
      badge="The waitlist is open"
      title="Earn 30% recurring"
      accent="for every referral"
      text="Join the Verlab affiliate program and get paid every month your referrals stay subscribed. No cap, no complicated tiers."
      actions={
        <div id="waitlist" className="w-full scroll-mt-28">
          <WaitlistForm />
          <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
            {STAT_CHIPS.map(({ label, icon: Icon }) => (
              <li key={label} className="flex items-center gap-2 text-[15px] text-white/80">
                <Icon aria-hidden className="h-4 w-4 shrink-0 text-[#6db6ff]" />
                {label}
              </li>
            ))}
          </ul>
        </div>
      }
      sheetClassName="pt-6 sm:pt-10"
    >
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-xl text-center">
          <span className="text-sm font-medium text-subtle">How it works</span>
          <h2 className="mt-3.5 st-title st-h2 text-heading">
            Three steps to your first payout
          </h2>
          <p className="mt-3 text-base text-body sm:mt-3.5 sm:text-[17px]">
            Share a link, and earn while they stay.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:mt-12 sm:grid-cols-3 sm:gap-5">
          {STEPS.map((step, i) => (
            <div key={step.title} className="vs-card p-4 sm:p-[22px] nest-r-20 nest-b-1 nest-p-4 sm:nest-p-5.5">
              <div className="relative mb-4 h-[150px] overflow-hidden rounded-nested-16 bg-[linear-gradient(180deg,#f3f5f8,#e9edf3)] sm:mb-[18px] sm:h-[160px]">
                <step.art />
              </div>
              <div className="inline-flex items-center gap-2 text-[15px] font-bold text-heading">
                <span className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-primary text-[12px] font-bold text-white">
                  {i + 1}
                </span>
                {step.title}
              </div>
              <p className="mt-2 text-sm leading-[1.55] text-subtle">{step.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-xl text-center">
          <span className="text-sm font-medium text-subtle">Why partner with us</span>
          <h2 className="mt-3.5 st-title st-h2 text-heading">
            Built to actually pay out
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:mt-12 sm:grid-cols-2 sm:gap-5">
          {BENEFITS.map((benefit) => (
            <Card key={benefit.title} hoverLift className="flex flex-col gap-0 nest-r-20 nest-b-1 nest-p-6">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-nested-12 vs-tile">
                <benefit.icon className="h-[22px] w-[22px]" strokeWidth={1.8} />
              </div>
              <h3 className="font-ui text-[19px] font-semibold tracking-[-0.2px] text-heading">{benefit.title}</h3>
              <p className="mt-2 text-sm leading-[1.6] text-subtle">{benefit.description}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="text-center">
          <span className="text-sm font-medium text-subtle">FAQs</span>
          <h2 className="mt-3.5 st-title st-h2 text-heading">
            Affiliate program questions
          </h2>
        </div>

        <div className="mt-8 sm:mt-12">
          <Accordion items={FAQ_ITEMS} />
        </div>
      </section>
    </PageShell>
  );
}
