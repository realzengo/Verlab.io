import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import "./voice-tag.css";

// Audio tags, e.g. [angry], [whispers], [laughs harder].
const AUDIO_TAG = /(\[[^\]\n]{1,200}\])/g;

export type TagMood = "joy" | "soft" | "fire" | "blue" | "sly" | "plain";

const MOODS: [TagMood, RegExp][] = [
  ["joy", /laugh|giggl|chuckl|excit|happ|joy|cheer|delight|enthus|sing/],
  ["soft", /whisper|soft|calm|gentl|quiet|sigh|exhal|inhal|breath|pause|slow|warm|tender/],
  ["fire", /ang(ry|er)|shout|yell|furious|rage|scream|loud|intens|urgent|panic|fear|scare|gasp/],
  ["blue", /sad|cry|sob|tear|sorrow|melanchol|nervous|tired|disappoint|hesita/],
  ["sly", /sarcas|mischiev|curious|smirk|play|tease|dramatic|surpris|myster|sly/],
];

/** The feeling a tag asks for, which gives it its colours and its wave. */
export function tagMood(tag: string): TagMood {
  const words = tag.toLowerCase();
  return MOODS.find(([, test]) => test.test(words))?.[0] ?? "plain";
}

/** One tag as a chip. The brackets stay in the text but go unseen: a small
 * voice wave stands in for the first. Nothing here is wider than its text in
 * `vt-font`, so the chip can lie exactly under the letters of a text field. */
export function VoiceTag({ children, open = false }: { children: string; open?: boolean }) {
  const words = children.replace(/^\[|\]$/g, "");
  return (
    <mark data-mood={tagMood(words)} className={cn("vt vt-font", open && "vt-open")}>
      <span className="vt-wave">
        [<i />
        <i />
        <i />
      </span>
      <span className="vt-text">{words}</span>
      {!open && <span className="vt-end">]</span>}
    </mark>
  );
}

/** Text with its tags drawn as chips. */
export function TaggedText({ text }: { text: string }): ReactNode {
  const seen = new Map<string, number>();
  return text.split(AUDIO_TAG).map((part, index) => {
    if (index % 2 === 0) return part;
    // Named after the tag, not its place, so typing a new one earlier in the
    // text plays the entrance on that one only.
    const count = (seen.get(part) ?? 0) + 1;
    seen.set(part, count);
    return <VoiceTag key={`${part}${count}`}>{part}</VoiceTag>;
  });
}
