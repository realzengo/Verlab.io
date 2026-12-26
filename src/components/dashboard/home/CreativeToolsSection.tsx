import Link from "next/link";
import { ToolFilm, type ToolFilmName } from "@/components/dashboard/ToolFilm";

const FEATURED: { title: string; href: string; film: ToolFilmName }[] = [
  { title: "Video Generator: any idea, a finished shot", href: "/video-generator", film: "video" },
  { title: "Scriptwriter: hook, story, payoff", href: "/scripts", film: "script" },
  { title: "Voiceover: a voice for every line", href: "/voiceover-generator", film: "voice" },
];

/** The home screen opens on media: three films, edge to edge. On small
 * screens the row scrolls sideways. */
export function CreativeToolsSection() {
  return (
    <section className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 [scrollbar-width:none] md:-mx-5 md:scroll-px-5 md:px-5 lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-5 lg:overflow-visible lg:px-0">
      {FEATURED.map((tool) => (
        <Link
          key={tool.href}
          href={tool.href}
          className="group block w-[84vw] max-w-[512px] shrink-0 snap-start rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-primary lg:w-auto lg:max-w-none"
        >
          <span className="vs-media aspect-video">
            <ToolFilm name={tool.film} className="vs-media-zoom" />
          </span>
          <span className="vs-title mt-3 block truncate text-sm leading-5 tracking-[0.1px]! text-heading">{tool.title}</span>
        </Link>
      ))}
    </section>
  );
}
