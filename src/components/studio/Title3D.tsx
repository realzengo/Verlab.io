import Image from "next/image";
import { cn } from "@/lib/utils";

// Most tools have a wordmark of its own, in its own metal, lit and rendered in
// Blender (scripts/tool-titles.py): one file for the white theme and one for
// the dark. The words are still there for screen readers. `className` sets the width; the height follows.

const TITLES = {
  "viral-clips": [1800, 222],
  bending: [1500, 527],
  "viral-script": [1500, 450],
  "image-generator": [1500, 358],
  "video-generator": [1500, 350],
  "niche-finder": [1500, 446],
  "verlab-mcp": [1800, 153],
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
