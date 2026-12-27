import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/landing/site/PageShell";

export const metadata: Metadata = { title: "Page not found | Verlab" };

export default function NotFound() {
  return (
    <PageShell
      light
      title="This page"
      accent="doesn't exist"
      text="The link may be old, or the address has a typo."
      sheetClassName="pb-24 sm:pb-40"
      actions={
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Link href="/" className="vs-btn h-12 rounded-[12px]! px-7 text-[16px]">
            Go home
          </Link>
          <Link href="/contact" className="inline-flex h-12 items-center justify-center rounded-[12px] bg-[#eef1f6] px-7 text-[16px] font-medium text-[#0a0b0d] outline-none transition-colors hover:bg-[#e4e9f1] focus-visible:ring-2 focus-visible:ring-primary">
            Contact us
          </Link>
        </div>
      }
    >
      {null}
    </PageShell>
  );
}
