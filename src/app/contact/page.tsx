import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Mail } from "lucide-react";
import { PageShell } from "@/components/landing/site/PageShell";
import { BezelPanel } from "@/components/brand/BrandKit";
import { LEGAL_DOCS } from "@/components/legal/legalDocs";
import { CONTACT_EMAIL, CONTACT_MAILTO, OPERATOR_COUNTRY, OPERATOR_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Contact | Verlab",
  description: `Contact Verlab at ${CONTACT_EMAIL} for support, billing, refunds, privacy or copyright questions. We reply within 24 hours.`,
};

export default function ContactPage() {
  return (
    <PageShell title="Get in touch" text="Support, billing, refunds, privacy and copyright all go to one inbox. We reply within 24 hours."
      actions={
        <a href={CONTACT_MAILTO} className="vs-btn h-14 max-w-full gap-3 rounded-[16px]! px-6 text-[16px] sm:px-8 sm:text-[17px]">
          <Mail className="size-[18px] shrink-0" strokeWidth={1.75} />
          <span className="truncate">{CONTACT_EMAIL}</span>
        </a>
      }
    >
      <div className="mx-auto w-full max-w-[760px] px-4 pb-20 pt-12 sm:px-6 sm:pb-28 sm:pt-16">
      <BezelPanel>
        <p className="border-b border-hairline px-6 py-4 text-sm font-medium text-heading">Policies</p>
        <ul className="divide-y divide-hairline">
          {LEGAL_DOCS.map((doc) => (
            <li key={doc.href}>
              <Link href={doc.href} className="group flex items-center gap-4 px-6 py-5 transition-colors hover:bg-(--vs-fill)">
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
        <p className="mt-8 text-center text-[15px] text-subtle">
          Verlab is operated by {OPERATOR_NAME}, {OPERATOR_COUNTRY}.
        </p>
      </div>
    </PageShell>
  );
}
