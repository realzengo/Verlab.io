import { YouTubeIcon } from "@/components/landing/PlatformIcons";
import { StepGlass, StepLines, StepPhoto, type HowStep } from "@/components/studio/ToolStage";

const STILLS = "/images/shorts";

/** How Niche Bending works, in three pictures. */
export const BEND_STEPS: HowStep[] = [
  {
    title: "Analyze",
    text: "Paste the channel. Verlab reads its top 10 videos.",
    art: (
      <>
        {["skeleton-electrician.jpg", "skeleton-rich.jpg", "skeleton-office.jpg"].map((file, i) => (
          <StepPhoto key={file} src={`${STILLS}/${file}`} className={["h-[64%] w-[23%] -translate-x-[165%] -translate-y-[66%] -rotate-6", "h-[64%] w-[23%] -translate-x-1/2 -translate-y-[72%]", "h-[64%] w-[23%] translate-x-[65%] -translate-y-[66%] rotate-6"][i]} />
        ))}
        <StepGlass className="bottom-6 left-1/2 w-[76%] -translate-x-1/2">
          <YouTubeIcon className="h-4 w-4 shrink-0" />
          <span className="min-w-0 flex-1 truncate font-normal text-body">youtube.com/@channel</span>
          <span className="vs-generate flex h-8 items-center rounded-lg px-3 text-xs">Analyze</span>
        </StepGlass>
      </>
    ),
  },
  {
    title: "Choose a bend",
    text: "Three new niches for the same format. Pick the one you want to make.",
    art: (
      <>
        <StepPhoto src={`${STILLS}/pirate.jpg`} className="h-[72%] w-[26%] -translate-x-[142%] -translate-y-1/2 -rotate-[8deg] group-hover/step:-rotate-[12deg]" />
        <StepPhoto src={`${STILLS}/lobster.jpg`} className="h-[72%] w-[26%] translate-x-[42%] -translate-y-1/2 rotate-[8deg] group-hover/step:rotate-[12deg]" />
        <StepPhoto src={`${STILLS}/cavemen.jpg`} lit className="h-[86%] w-[31%] -translate-x-1/2 -translate-y-1/2" />
      </>
    ),
  },
  {
    title: "Your SOP",
    text: "A full scripting playbook: hooks, structure, storytelling and retention.",
    art: (
      <span className="vs-pop absolute left-1/2 top-7 flex h-[300px] w-[66%] -translate-x-1/2 flex-col gap-4 rounded-[18px] p-5 text-left transition-transform duration-500 group-hover/step:-translate-y-2">
        {["Hook playbook", "Script structure", "Storytelling", "Retention"].map((name, i) => (
          <span key={name} className="flex flex-col gap-2">
            <span className="flex items-center gap-2 text-[13px] font-semibold text-heading">
              <span className="h-2 w-2 rounded-full bg-primary" />
              {name}
            </span>
            <StepLines widths={[[94, 70], [88, 52], [96, 64], [80, 40]][i]} />
          </span>
        ))}
      </span>
    ),
  },
];
