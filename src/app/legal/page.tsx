import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageShell } from "@/components/landing/site/PageShell";
import { BezelPanel } from "@/components/brand/BrandKit";
import { LEGAL_DOCS } from "@/components/legal/legalDocs";
import { LEGAL_LINK } from "@/components/legal/prose";
import { CONTACT_EMAIL, CONTACT_MAILTO, OPERATOR_STATEMENT } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Legal | Verlab",
  description: "Verlab's Terms of Service, Privacy Policy, Refund Policy and AI Safety Policy, written in plain language.",
};

export default function LegalHubPage() {
  return (
    <PageShell title="The fine print," accent="made readable" text="How Verlab works, what we do with your data, and how billing works, in one place.">
      <div className="mx-auto w-full max-w-[760px] px-4 pb-20 pt-12 sm:px-6 sm:pb-28 sm:pt-16">
      <BezelPanel>
        <ul className="divide-y divide-hairline">
          {LEGAL_DOCS.map((doc) => (
            <li key={doc.href}>
              <Link
                href={doc.href}
                className="group flex items-center gap-4 px-6 py-5 transition-colors hover:bg-(--vs-fill)"
              >
                <doc.icon className="size-[18px] shrink-0 text-subtle" strokeWidth={1.5} />
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-medium text-heading">{doc.label}</span>
                  <span className="mt-0.5 block text-sm text-subtle">{doc.description}</span>
                </span>
                <ArrowRight
                  className="size-4 shrink-0 text-subtle transition-transform group-hover:translate-x-0.5"
                  strokeWidth={1.5}
                />
              </Link>
            </li>
          ))}
        </ul>
      </BezelPanel>
        <div className="mt-8 text-center text-[15px] leading-7 text-subtle">
          <p>{OPERATOR_STATEMENT}</p>
          <p>
            Questions about any of these?{" "}
            <a href={CONTACT_MAILTO} className={LEGAL_LINK}>
              {CONTACT_EMAIL}
            </a>
          </p>
        </div>
      </div>
    </PageShell>
  );
}
