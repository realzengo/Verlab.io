import { Check, Download, FileText, Link2 } from "lucide-react";
import { StepGlass, StepPhoto, type HowStep } from "@/components/studio/ToolStage";

const HD = "/images/shorts";
const LINES = [
  ["0:00", "A farmer entered a five day race"],
  ["0:03", "He showed up in overalls and boots"],
  ["0:06", "Everyone else stopped to sleep"],
  ["0:09", "He never did, and won by ten hours"],
];

function Lines({ active, count = LINES.length }: { active: number; count?: number }) {
  return (
    <span className="flex flex-col gap-1">
      {LINES.slice(0, count).map(([time, text], i) => (
        <span key={time} className={`flex gap-2.5 rounded-[9px] px-2 py-1.5 text-left text-[13px] font-medium leading-[18px] ${i === active ? "bg-primary/10 text-heading" : "text-body"}`}>
          <span className="w-8 shrink-0 tabular-nums text-primary dark:text-[#7d9dff]">{time}</span>
          {text}
        </span>
      ))}
    </span>
  );
}

export const TRANSCRIPT_STEPS: HowStep[] = [
  {
    title: "Paste the link",
    text: "A TikTok, a Reel, a Short or a YouTube video.",
    art: (
      <>
        <StepPhoto src={`${HD}/pirate.jpg`} className="h-[86%] w-[34%] -translate-x-[96%] -translate-y-[44%] -rotate-6 group-hover/step:-rotate-3" />
        <StepPhoto src={`${HD}/marathon.jpg`} className="h-[86%] w-[34%] -translate-x-[4%] -translate-y-[44%] rotate-6 group-hover/step:rotate-3" />
        <StepGlass className="bottom-6 left-1/2 w-[80%] -translate-x-1/2">
          <Link2 className="h-4 w-4 shrink-0 text-subtle" />
          <span className="min-w-0 flex-1 truncate font-normal text-body">tiktok.com/@channel/video</span>
        </StepGlass>
      </>
    ),
  },
  {
    title: "Read every line",
    text: "Each sentence with the second it was said.",
    art: (
      <span className="absolute left-1/2 top-1/2 block w-[82%] -translate-x-1/2 -translate-y-1/2 rounded-[18px] bg-(--vs-panel) p-3 shadow-[0_18px_40px_-20px_rgba(0,0,0,0.35)] transition-transform duration-500 group-hover/step:-translate-y-[54%]">
        <Lines active={1} />
      </span>
    ),
  },
  {
    title: "Copy it or export it",
    text: "Take one transcript, or your whole history at once.",
    art: (
      <span className="absolute left-1/2 top-1/2 flex w-[74%] -translate-x-1/2 -translate-y-1/2 flex-col gap-2.5">
        {["farmer-race.txt", "rich-skeleton.csv", "blackbeard.json"].map((file, i) => (
          <span key={file} className="flex items-center gap-3 rounded-[14px] bg-(--vs-panel) p-3 text-left text-sm font-medium text-heading shadow-[0_14px_30px_-20px_rgba(0,0,0,0.4)]">
            <span className="vs-tile h-9 w-9">
              <FileText className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1 truncate">{file}</span>
            {i === 0 ? <Check className="h-4 w-4 text-primary" strokeWidth={2.5} /> : <Download className="h-4 w-4 text-subtle" />}
          </span>
        ))}
      </span>
    ),
  },
];
