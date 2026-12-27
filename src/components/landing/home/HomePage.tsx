import { CloneBanner } from "@/components/studio/CloneBanner";
import { FeaturedTools } from "@/components/dashboard/home/FeaturedTools";
import { Faq } from "@/components/landing/Faq";
import { Footer } from "@/components/landing/Footer";
import { Hero } from "@/components/landing/Hero";
import { Nav } from "@/components/landing/Nav";
import { CoverRow, MadeWithWall, McpBanner } from "@/components/studio/sections";
import { APP_URL } from "@/lib/constants";
import { CreatorsSection, EverythingSection, StepsSection } from "./HomeSections";

/** The landing page: solid white, big media, the brand blue as the only loud colour. */
export function HomePage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-white text-body">
      <Nav />
      <main>
        <Hero />

        <div className="mx-auto flex max-w-[1760px] flex-col gap-24 px-4 pb-14 pt-20 sm:gap-[168px] sm:pb-24 sm:pt-28 md:px-8">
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
        </div>

        <Faq />
      </main>
      <Footer />
    </div>
  );
}
