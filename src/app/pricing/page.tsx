import type { Metadata } from "next";
import { PageShell } from "@/components/landing/site/PageShell";
import { PricingSection } from "@/components/landing/PricingSection";
import { Faq } from "@/components/landing/Faq";
import { PRICING_FAQ_ITEMS } from "@/lib/mock/faq";

export const metadata: Metadata = {
  title: "Pricing | Verlab",
  description:
    "Verlab plans and prices: Core, Pro and Scale, billed monthly or yearly in USD. Cancel anytime, with a 14-day refund policy.",
};

export default function PricingPage() {
  return (
    <PageShell title="Simple, transparent pricing" accent="for creators" text="Every tool on every plan. Change or cancel whenever you want." light>
      <PricingSection showComparison={false} />
      <Faq items={PRICING_FAQ_ITEMS} heading="Pricing questions" />
    </PageShell>
  );
}
