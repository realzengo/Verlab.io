import { HowItWorks, StepGlass, StepPhoto, type HowStep } from "@/components/studio/ToolStage";
import { ImagePlus, Sparkles } from "lucide-react";

const STEPS: HowStep[] = [
  {
    title: "Add a frame",
    text: "Start from an image, or skip it and use words only",
    art: (
      <>
        <StepPhoto src="/images/shorts/pirate.jpg" className="h-[82%] w-[34%] -translate-x-[118%] -translate-y-1/2 -rotate-6" />
        <StepPhoto src="/images/shorts/cavemen.jpg" className="h-[82%] w-[34%] translate-x-[18%] -translate-y-1/2 rotate-6" />
        <StepPhoto src="/images/shorts/skeleton-rich.jpg" lit className="h-[90%] w-[38%] -translate-x-1/2 -translate-y-1/2 group-hover/step:-translate-y-[54%]" />
        <StepGlass className="bottom-6 left-1/2 flex w-max -translate-x-1/2 items-center gap-2">
          <ImagePlus className="h-4 w-4" /> Start frame
        </StepGlass>
      </>
    ),
  },
  {
    title: "Describe it",
    text: "Write what happens, then pick a model and a length",
    art: (
      <span className="absolute left-1/2 top-1/2 block w-[82%] -translate-x-1/2 -translate-y-1/2 rounded-[20px] bg-(--vs-panel) p-4 text-left shadow-[0_18px_40px_-20px_rgba(0,0,0,0.3)] transition-transform duration-500 group-hover/step:-translate-y-[54%]">
        <span className="block text-sm leading-5 text-heading">A skeleton sits in a bathtub full of cash and counts his money.</span>
        <span className="mt-4 flex items-center justify-between gap-2">
          <span className="flex h-8 items-center rounded-full bg-(--vs-grey) px-3 text-xs font-medium text-heading">8s</span>
          <span className="vs-generate flex h-8 items-center gap-1.5 rounded-[10px] px-3.5 text-xs">
            <Sparkles className="h-3 w-3" /> Generate
          </span>
        </span>
      </span>
    ),
  },
  {
    title: "Get your video",
    text: "Generate, then download it without a watermark",
    art: <StepPhoto src="/images/shorts/skeleton-rich.jpg" lit play className="h-[90%] w-[46%] -translate-x-1/2 -translate-y-1/2 group-hover/step:scale-[1.03]" />,
  },
];

/** The empty results panel: how the tool works, in three pictures. */
export function GeneratorSteps() {
  return <HowItWorks steps={STEPS} compact className="mt-10 w-full" />;
}
