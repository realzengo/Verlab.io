import type { NicheBendChannelAnalysis } from "@/lib/types";
import { ChannelAvatar } from "./ChannelAvatar";

export function ChannelAnalysisSummary({
  analysis,
  hideChannel = false,
}: {
  analysis: NicheBendChannelAnalysis;
  /** Skip the channel row when the surrounding UI already shows it. */
  hideChannel?: boolean;
}) {
  return (
    <div className="grid grid-cols-1 gap-2 text-left sm:grid-cols-2">
      {!hideChannel && (
        <div className="vs-group flex items-center gap-3 p-4 sm:col-span-2 sm:p-5">
          <ChannelAvatar name={analysis.channelName} avatarUrl={analysis.avatarUrl} platform={analysis.platform} size={40} />
          <div className="min-w-0">
            <p className="truncate text-[15px] font-medium text-heading">{analysis.channelName}</p>
            <p className="text-[13px] text-subtle">{analysis.platform === "youtube" ? "YouTube" : "TikTok"}</p>
          </div>
        </div>
      )}

      <div className="vs-group p-4 sm:p-5">
        <p className="vs-label">Detected niche</p>
        <p className="mt-2 text-[15px] leading-6 text-heading">{analysis.detectedNiche}</p>
      </div>

      <div className="vs-group p-4 sm:p-5">
        <p className="vs-label">Format</p>
        <p className="mt-2 text-[15px] leading-6 text-heading">{analysis.format}</p>
      </div>

      <div className="vs-group p-4 sm:col-span-2 sm:p-5">
        <p className="vs-label">Top {analysis.topVideos.length} videos</p>
        <ol className="mt-3 flex flex-col gap-3">
          {analysis.topVideos.map((video, i) => (
            <li key={i} className="flex items-baseline gap-4">
              <span className="min-w-0 flex-1 text-[15px] leading-6 text-heading">{video.title}</span>
              <span className="shrink-0 text-[13px] tabular-nums text-subtle">{video.views} views</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
