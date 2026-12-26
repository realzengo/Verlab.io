import { PinWall } from "@/components/studio/PinWall";

const SHAPES = ["mark", "voice", "video"] as const;

/** The left half of the sign-in page: a living wall of pins with one line under it. */
export function AuthShowcasePanel() {
  return (
    <div className="relative isolate h-full overflow-hidden rounded-[24px] bg-[#0a2bd0]">
      <PinWall shapes={SHAPES} cols={136} rows={124} view={98} at={[1, 7]} scale={0.94} />
      <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[42%] bg-[linear-gradient(180deg,transparent,rgba(2,14,70,0.72)_52%,rgba(2,12,60,0.96))]" />
      <div className="pointer-events-none absolute inset-x-8 bottom-9 xl:inset-x-10 xl:bottom-10">
        <h2 className="vs-title max-w-[620px] text-balance text-[44px] leading-[0.94] text-white xl:text-[60px] [@media(max-height:760px)]:text-[40px]!">
          Find the niche.
          <br />
          Make the video.
        </h2>
        <p className="mt-4 max-w-[460px] text-balance text-base leading-6 text-white/75 xl:text-[17px] [@media(max-height:760px)]:hidden">Niches, scripts, voices, clips and videos, all in one studio.</p>
      </div>
    </div>
  );
}
