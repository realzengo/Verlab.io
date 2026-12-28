import { CloneBanner } from "@/components/studio/CloneBanner";
import { ToolWall } from "@/components/studio/ToolWall";
import { FeaturedTools } from "@/components/dashboard/home/FeaturedTools";
import { CoverRow, MadeWithWall, McpBanner } from "@/components/studio/sections";

export default function AppHome() {
  return (
    <div className="flex flex-col gap-14 pt-1 sm:gap-[76px]">
      <CoverRow />
      <FeaturedTools />
      <ToolWall />
      <CloneBanner href="/bend" cta="Try Niche Bending" />
      <MadeWithWall title="Made with Verlab" cta="Make yours" href="/video-generator" />
      <McpBanner href="/mcp" />
    </div>
  );
}
