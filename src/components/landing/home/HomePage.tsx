import { MadeWithWall } from "@/components/studio/sections";
import { Faq } from "@/components/landing/Faq";
import { Footer } from "@/components/landing/Footer";
import { Hero } from "@/components/landing/Hero";
import { Nav } from "@/components/landing/Nav";
import { AssistantSection, BendSection, CreatorsSection, EverythingSection, LastCall, ModelStrip, PerksSection, WallSection, StepsSection, WRAP } from "@/components/landing/site/HomeSections";
import { getSiteAnnouncements } from "@/lib/server/announcements";
import { SiteTitle } from "@/components/landing/site/Reveal";
import { PhoneBar } from "@/components/landing/site/PhoneBar";
import { SolutionsTour } from "@/components/landing/site/SolutionsTour";

/** A white sheet with round shoulders, lying over the dark stage before it. */
const SHEET = "relative z-10 rounded-[26px] bg-white sm:rounded-[34px]";

/** The landing page: it opens on white, then dark stages and white sheets by turns, one blue. */
export async function HomePage() {
  const announcements = await getSiteAnnouncements();
  return (
    <div className="min-h-screen overflow-x-clip bg-[#01040c] text-body">
      <Nav announcements={announcements} />
      <main>
        <Hero />

        <div className={`${SHEET} rounded-t-none! pb-16 sm:pb-28`}>
          <ModelStrip />
          <section id="solutions" className="scroll-mt-20 pt-16 sm:pt-32">
            <SiteTitle text="Research, scripts, voices, pictures and video, all in one account.">Our solutions</SiteTitle>
            <div className="mt-7 sm:mt-12">
              <SolutionsTour />
            </div>
          </section>
          <div className="pt-16 sm:pt-28">
            <EverythingSection />
          </div>
          <div className="pt-16 sm:pt-36">
            <StepsSection />
          </div>
        </div>

        <WallSection />

        <div className={`${SHEET} st-haze py-16 sm:py-28`}>
          <PerksSection />
        </div>

        <BendSection />
        <AssistantSection />

        <div className={`${SHEET} rounded-b-none! pt-16 sm:pt-28`}>
          <CreatorsSection />
          <div className={`${WRAP} pt-16 sm:pt-36`}>
            <SiteTitle text="Faceless shorts from one owner's channels, one niche each.">Made with Verlab</SiteTitle>
            <div className="mt-7 sm:mt-14">
              <MadeWithWall cta="Make yours" href="/pricing" />
            </div>
          </div>
          <div className="pt-10 sm:pt-20">
            <Faq />
          </div>
          <LastCall />
        </div>
      </main>
      <Footer />
      <PhoneBar />
    </div>
  );
}
