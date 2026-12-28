import type { ReactNode } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { PageShell } from "@/components/landing/site/PageShell";
import { BezelPanel } from "@/components/brand/BrandKit";
import { LegalToc } from "@/components/legal/LegalToc";
import { LEGAL_DOCS } from "@/components/legal/legalDocs";
import { clauseNumber } from "@/components/legal/prose";
import { cn } from "@/lib/utils";

export type LegalSection = {
  id: string;
  title: string;
  body: ReactNode;
};

export type LegalHighlight = {
  icon: LucideIcon;
  text: string;
};

type LegalPageLayoutProps = {
  activeHref: string;
  title: string;
  description: string;
  /** Optional line under the description, e.g. who the document applies to. */
  intro?: ReactNode;
  effectiveDate: string;
  updatedDate: string;
  highlights: LegalHighlight[];
  sections: LegalSection[];
};

export function LegalPageLayout({
  activeHref,
  title,
  description,
  intro,
  effectiveDate,
  updatedDate,
  highlights,
  sections,
}: LegalPageLayoutProps) {
  return (
    <PageShell
      title={title}
      text={
        <>
          {description}
          {intro && <span className="mt-4 block text-sm leading-6 text-white/60">{intro}</span>}
        </>
      }
      badge={
        <span className="flex items-center gap-2 whitespace-nowrap text-[11px] sm:text-[13px]">
          Effective {effectiveDate}
          <span aria-hidden className="h-3.5 w-px bg-white/20" />
          Updated {updatedDate}
        </span>
      }
    >
        <div className="mx-auto w-full max-w-[1328px] px-4 pb-24 sm:px-6">
          {/* Document switcher */}
          <nav
            aria-label="Legal documents"
            className="flex gap-6 pt-8 sm:pt-10 overflow-x-auto border-b border-hairline [scrollbar-width:none] sm:gap-8 [&::-webkit-scrollbar]:hidden"
          >
            {LEGAL_DOCS.map((doc) => {
              const isActive = doc.href === activeHref;
              return (
                <Link
                  key={doc.href}
                  href={doc.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "-mb-px shrink-0 whitespace-nowrap border-b-2 pb-3 text-[15px] transition-colors",
                    isActive
                      ? "border-heading font-medium text-heading"
                      : "border-transparent text-subtle hover:text-heading"
                  )}
                >
                  {doc.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-8 grid grid-cols-1 gap-8 lg:mt-12 lg:grid-cols-[232px_minmax(0,1fr)] lg:gap-16">
            <aside className="sticky top-16 z-30 max-lg:-mx-4 max-lg:bg-surface max-lg:px-4 max-lg:py-2.5 max-lg:shadow-[inset_0_-1px_0_var(--color-hairline)] sm:max-lg:-mx-6 sm:max-lg:px-6 self-start max-lg:self-stretch lg:top-32">
              <LegalToc items={sections.map(({ id, title: sectionTitle }) => ({ id, title: sectionTitle }))} />
            </aside>

            <div className="min-w-0">
              <BezelPanel>
                <p className="border-b border-hairline px-6 py-4 text-sm font-medium text-heading">The short version</p>
                <ul className="grid divide-y divide-hairline sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                  {highlights.map(({ icon: HighlightIcon, text }) => (
                    <li key={text} className="flex items-start gap-3 px-5 py-4 sm:flex-col sm:gap-4 sm:p-6">
                      <HighlightIcon className="mt-[3px] size-[18px] shrink-0 text-subtle sm:mt-0" strokeWidth={1.5} />
                      <p className="text-[15px] leading-6 text-heading">{text}</p>
                    </li>
                  ))}
                </ul>
              </BezelPanel>

              <div className="mt-6">
                {sections.map((section, index) => (
                  <section
                    key={section.id}
                    id={section.id}
                    className="scroll-mt-36 border-t border-hairline py-10 first:border-t-0 sm:grid sm:grid-cols-[56px_minmax(0,1fr)]"
                  >
                    <span className="font-mono text-[13px] tabular-nums leading-8 text-subtle">
                      {clauseNumber(index)}
                    </span>
                    <div className="min-w-0 max-w-[680px]">
                      <h2 className="text-[22px] font-semibold leading-8 tracking-[-0.01em] text-heading">
                        {section.title}
                      </h2>
                      <div className="mt-4 space-y-4 text-[15px] leading-[1.75] text-body">{section.body}</div>
                    </div>
                  </section>
                ))}
              </div>
            </div>
          </div>
        </div>
    </PageShell>
  );
}
