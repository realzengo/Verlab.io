import Image from "next/image";
import { cn } from "@/lib/utils";

// Every tool has a wordmark of its own, drawn letter by letter: one file for
// the white theme and one for the dark. The words are still there for screen
// readers. `className` sets the width; the height follows.

const TITLES = {
  "viral-clips": [2400, 281],
  bending: [2400, 405],
  "any-video": [2400, 327],
  "viral-script": [2400, 288],
  "image-generator": [2400, 187],
  "video-generator": [2400, 205],
  voiceover: [2400, 303],
  "niche-finder": [2400, 475],
  "verlab-mcp": [2400, 281],
} as const;

export type Title3DName = keyof typeof TITLES;

/** `tone` pins one version, for a wordmark that stands on a picture. */
export function Title3D({ name, text, tone, className }: { name: Title3DName; text: string; tone?: "light" | "dark"; className?: string }) {
  const [width, height] = TITLES[name];
  return (
    <>
      <span className="sr-only">{text}</span>
      {(tone ? [tone] : (["light", "dark"] as const)).map((theme) => (
        <Image
          key={theme}
          src={`/images/titles/${name}-${theme}.webp`}
          alt=""
          aria-hidden
          width={width}
          height={height}
          priority={theme === "light"}
          unoptimized
          draggable={false}
          className={cn("h-auto max-w-full select-none", tone ? "block" : theme === "light" ? "block dark:hidden" : "hidden dark:block", className)}
        />
      ))}
    </>
  );
}
