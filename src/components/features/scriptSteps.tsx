import { Check, FileBadge, FileText } from "lucide-react";
import { StepGlass, StepPhoto, type HowStep } from "@/components/studio/ToolStage";
import { cn } from "@/lib/utils";

const PARTS = [
  ["Hook", "This skeleton made $1.8 million on a pole."],
  ["Story", "He took the job nobody else wanted."],
  ["Payoff", "Now he retires before his own lawyer."],
];

function Script({ className }: { className?: string }) {
  return (
    <span className={cn("flex flex-col divide-y divide-(--vs-line-soft) text-left", className)}>
      {PARTS.map(([label, text]) => (
        <span key={label} className="block py-2.5 first:pt-0 last:pb-0">
          <span className="block text-xs font-semibold text-primary dark:text-[#7d9dff]">{label}</span>
          <span className="mt-0.5 block text-[13px] font-medium leading-[18px] text-heading">{text}</span>
        </span>
      ))}
    </span>
  );
}

const FILES = [
  { icon: FileText, name: "Transcript", note: "Up to 10 files" },
  { icon: FileBadge, name: "SOP", note: "One file" },
];

export const SCRIPT_STEPS: HowStep[] = [
  {
    title: "Describe the video",
    text: "One line is enough. Say who it's for and what happens.",
    art: (
      <>
        <StepPhoto src="/images/shorts/skeleton-electrician.jpg" className="h-[92%] w-[40%] -translate-x-1/2 -translate-y-[42%] -rotate-3 group-hover/step:rotate-0" />
        <StepGlass className="bottom-6 left-1/2 w-[80%] -translate-x-1/2 leading-[18px]">A skeleton electrician who retires rich</StepGlass>
      </>
    ),
  },
  {
    title: "Add what already works",
    text: "Drop in transcripts and an SOP, and the script follows them.",
    art: (
      <span className="absolute left-1/2 top-1/2 flex w-[78%] -translate-x-1/2 -translate-y-1/2 gap-3">
        {FILES.map((file) => (
          <span key={file.name} className="flex aspect-square flex-1 flex-col items-center justify-center rounded-[20px] bg-(--vs-panel) text-sm font-medium text-heading shadow-[0_18px_40px_-24px_rgba(0,0,0,0.4)] transition-transform duration-500 odd:-rotate-3 even:rotate-3 group-hover/step:rotate-0">
            <span className="vs-tile h-11 w-11 rounded-[13px]!">
              <file.icon className="h-5 w-5" />
            </span>
            <span className="mt-3">{file.name}</span>
            <span className="text-xs font-normal text-subtle">{file.note}</span>
          </span>
        ))}
      </span>
    ),
  },
  {
    title: "Get the full script",
    text: "Edit it, copy it, or keep it in your history.",
    art: (
      <span className="absolute left-1/2 top-1/2 block w-[80%] -translate-x-1/2 -translate-y-1/2 rounded-[18px] bg-(--vs-panel) p-4 shadow-[0_18px_40px_-20px_rgba(0,0,0,0.35)] transition-transform duration-500 group-hover/step:-translate-y-[54%]">
        <Script />
        <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-primary text-white">
          <Check className="h-4 w-4" strokeWidth={3} />
        </span>
      </span>
    ),
  },
];
