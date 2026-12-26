import Link from "next/link";
import { Plus } from "lucide-react";
import { CloneBanner } from "@/components/studio/CloneBanner";
import { FeaturedTools } from "@/components/dashboard/home/FeaturedTools";
import { Footer } from "@/components/landing/Footer";
import { Hero } from "@/components/landing/Hero";
import { Nav } from "@/components/landing/Nav";
import { CoverRow, MadeWithWall, McpBanner } from "@/components/studio/sections";
import { APP_URL } from "@/lib/constants";
import { FAQ_ITEMS } from "@/lib/mock/faq";
import { CreatorsSection, EverythingSection, StepsSection } from "./HomeSections";

/** The landing page: solid white, big media, the brand blue as the only loud colour. */
export function HomePage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-white text-body">
      <Nav />
      <main>
        <Hero />

        <div className="mx-auto flex max-w-[1760px] flex-col gap-24 px-4 pb-28 pt-20 sm:gap-[168px] sm:pt-28 md:px-8">
          <div id="features" className="flex scroll-mt-20 flex-col gap-14">
            <CoverRow base={APP_URL} />
            <FeaturedTools base={APP_URL} />
          </div>

          <CloneBanner href="/pricing" />

          <EverythingSection base={APP_URL} />

          <StepsSection />

          <MadeWithWall title="Made with Verlab" cta="Make yours" href="/pricing" />

          <McpBanner href="/mcp" />

          <CreatorsSection />

          <section id="faq" className="grid scroll-mt-20 gap-6 lg:grid-cols-[1fr_1.6fr] lg:gap-12">
            <h2 className="vs-title text-[34px] leading-[0.96] text-heading sm:text-[54px]">
              Frequently asked <span className="text-primary">questions</span>
            </h2>
            <div className="divide-y divide-black/[0.08] border-y border-black/[0.08]">
              {FAQ_ITEMS.map((item) => (
                <details key={item.id} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg font-medium tracking-[-0.02em] text-heading outline-none focus-visible:text-primary [&::-webkit-details-marker]:hidden">
                    {item.question}
                    <span className="vs-edge flex h-8 w-8 shrink-0 items-center justify-center rounded-full">
                      <Plus className="h-4 w-4 transition-transform duration-200 group-open:rotate-45" />
                    </span>
                  </summary>
                  <p className="max-w-[720px] pb-6 text-[15px] leading-6 text-body">
                    {item.answer}
                    {item.link && (
                      <>
                        {" "}
                        <Link href={item.link.href} className="text-primary underline decoration-primary/30 underline-offset-[3px] hover:decoration-primary">{item.link.label}</Link>
                      </>
                    )}
                  </p>
                </details>
              ))}
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
