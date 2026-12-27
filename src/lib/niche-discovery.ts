import type { NicheName } from "@/lib/niches-catalog";

/** What the finder searches for in each niche. These are phrases faceless
 * creators really title their videos with, so a search lands on their videos
 * and not on whoever used a broad hashtag. */
export const DISCOVERY_PHRASES: Record<NicheName, string[]> = {
  History: ["history documentary", "forgotten history story", "medieval life explained", "ancient rome documentary", "what life was like in the past", "boring history for sleep"],
  Horror: ["scary stories animated", "true scary stories", "disturbing facts explained", "creepy internet mystery"],
  Crime: ["true crime documentary", "cold case solved", "unsolved mystery documentary", "mafia documentary"],
  Finance: ["personal finance animation", "economics explained collapse", "rise and fall of brand", "how company failed documentary"],
  Education: ["science explained what if", "physics explained simply", "space documentary", "evolution documentary"],
  Storytelling: ["revenge story narrated", "reddit stories", "animated story", "survival story true"],
  Entertainment: ["internet history documentary", "old cartoons dark theory", "things from the 1960s that disappeared", "mythology story explained"],
  Animals: ["animal documentary facts", "deep sea creatures", "extinct animals explained"],
  Explained: ["every type explained", "explained in 10 minutes paint", "stick figure explained", "levels explained animation"],
  Engineering: ["how it was built megaproject", "engineering explained 3d animation", "engineering failure explained", "plane crash explained"],
  Military: ["ww2 documentary untold story", "military history explained", "special forces mission story", "deadliest weapon history"],
  Sport: ["football story documentary", "boxing story documentary", "basketball story documentary"],
  Technology: ["ai explained future", "how technology works animation", "ai generated short film"],
  Psychology: ["psychology facts human behavior", "dark psychology", "signs of intelligence psychology", "stoicism wisdom"],
  Religion: ["bible stories animated", "book of enoch explained", "islamic stories"],
  "Crime & Psychology": ["criminal psychology explained", "interrogation analysis", "scam documentary fraud"],
  "Fitness & Health": ["what happens to your body", "health tips seniors over 60", "rare disease explained", "foods that heal explained"],
  Politics: ["geopolitics explained", "cold war spy story", "political history documentary"],
  Stats: ["data comparison animation", "size comparison 3d", "probability comparison"],
  Gaming: ["video game lore explained", "gaming history documentary", "minecraft story animation"],
  Games: ["game theory explained lore", "worst video games ever explained", "video game secrets"],
  "3D Animation": ["3d animation explained", "3d simulation satisfying", "blender animation short film"],
  "Movie Commentary": ["movie recap explained", "movie ending explained", "film analysis video essay"],
  Whiteboard: ["whiteboard animation explained", "animated book summary", "doodle animation story"],
  Cars: ["car history documentary", "engine explained", "car facts"],
  "Quizzes & Trivia": ["guess the quiz", "general knowledge quiz", "trivia quiz questions"],
  Brainrot: ["italian brainrot animation", "brainrot story", "brainrot quiz"],
  Geography: ["geography explained map", "why country is empty", "abandoned places history"],
  Media: ["tv show dark history", "rise and fall of tv channel", "cartoon explained"],
  Celebrity: ["old hollywood stars tragic", "actors who died forgotten", "royal family history documentary"],
  Bodycam: ["bodycam footage police", "police chase bodycam", "courtroom case explained"],
};

export type VideoLength = "short" | "long";

/** Long videos carry their own id prefix, so SQL can tell the two apart. */
export const LONG_VIDEO_ID_PREFIX = "ytl_";
export const videoLength = (id: string): VideoLength => (id.startsWith(LONG_VIDEO_ID_PREFIX) ? "long" : "short");

// Chosen to divide evenly into every breakpoint of the results grid
// (2/3/5/6 columns, see VIDEO_GRID) once the first six have gone to the
// spotlight, so the first page never leaves a ragged last row. Raised from
// 20 -- with deep paging now actually reaching the whole cached pool, a
// bigger page is the difference between the feed reading as a sample and
// reading as a catalog.
// Lives here, not in the client component: a
// server file importing a constant from a "use client" file gets a reference to
// it, not the number, and the first page came back empty.
export const VIDEOS_PER_PAGE = 36;

/** Views a video needs to lead the default feed. A long video earns far
 * fewer views than a Short for the same success. */
export const VIRAL_VIEW_FLOOR: Record<VideoLength, number> = { short: 50_000, long: 10_000 };

// Past this, a channel's views say how famous it is, not how good the idea is.
const MAX_FOLLOWERS = 5_000_000;
const SAVE_VIEW_FLOOR: Record<VideoLength, number> = { short: 15_000, long: 3_000 };

export interface ScoredVideo {
  id: string;
  platform: "tiktok" | "youtube";
  author: string;
  view_count: number;
  follower_count: number;
  posted_at: string | null;
  niche_category: string | null;
}

/** Is this find worth keeping at all? */
export function isWorthSaving(video: { id: string; viewCount: number; followerCount: number }): boolean {
  if (video.viewCount < SAVE_VIEW_FLOOR[videoLength(video.id)]) return false;
  if (video.followerCount > MAX_FOLLOWERS) return false;
  // A big channel's normal video is not a breakout.
  return video.followerCount < 100_000 || video.viewCount >= video.followerCount * 0.1;
}

const HOUR_MS = 3_600_000;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const hoursOld = (video: ScoredVideo, now: number) =>
  // Six hours at least: a few minutes of data says nothing about speed.
  video.posted_at ? Math.max((now - Date.parse(video.posted_at)) / HOUR_MS, 6) : Infinity;

/** Speed, reach beyond the creator's own following, and freshness. */
export function risingScore(video: ScoredVideo, now: number): number {
  const hours = hoursOld(video, now);
  // A long view is worth about ten Shorts views.
  const weight = videoLength(video.id) === "long" ? 1 : 0.1;
  const speed = Math.log10((video.view_count / hours) * weight + 1);
  // TikTok lists don't give the following: unknown counts as ordinary.
  const reach = video.follower_count > 0 ? Math.log10(clamp((video.view_count / Math.max(video.follower_count, 100)) * weight, 0.03, 100)) : 0;
  const freshness = 1.2 * (1 - clamp(hours / (24 * 45), 0, 1));
  return speed + 0.5 * reach + freshness;
}

const DAY_HOURS = 24;
const RECENT_DAYS = 14;
const NICHE_SAMPLE_MIN = 4;
const NICHE_BOOST_MAX = 0.4;

const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

/** How much each niche is speeding up: its last two weeks against its weeks
 * before, compared with the average niche. New videos always climb faster than
 * old ones, and taking the average away cancels that. */
export function nicheLift(videos: ScoredVideo[], now: number): Map<string, number> {
  const speeds = new Map<string, { recent: number[]; before: number[] }>();
  for (const video of videos) {
    if (!video.niche_category || !video.posted_at) continue;
    const hours = hoursOld(video, now);
    const entry = speeds.get(video.niche_category) ?? { recent: [], before: [] };
    entry[hours <= RECENT_DAYS * DAY_HOURS ? "recent" : "before"].push(video.view_count / hours);
    speeds.set(video.niche_category, entry);
  }
  const changes = [...speeds].flatMap(([niche, { recent, before }]) =>
    recent.length >= NICHE_SAMPLE_MIN && before.length >= NICHE_SAMPLE_MIN
      ? [[niche, Math.log10((median(recent) + 1) / (median(before) + 1))] as const]
      : []
  );
  if (changes.length < 2) return new Map();
  const average = changes.reduce((sum, [, change]) => sum + change, 0) / changes.length;
  return new Map(changes.map(([niche, change]) => [niche, clamp(change - average, -NICHE_BOOST_MAX, NICHE_BOOST_MAX)]));
}

const RECENT_PICKS = 12;
// Enough to pass any ordinary video nobody has checked, but not enough for one
// well-checked niche to push every other niche off the page.
const VERIFIED_BOOST = 2;

/** Best first, without one creator, niche or platform filling the page. */
export function rankRising<T extends ScoredVideo>(videos: T[], now: number, isVerified: (video: T) => boolean): T[] {
  const lift = nicheLift(videos, now);
  const waiting = videos
    .map((video) => ({
      video,
      score: risingScore(video, now) + (lift.get(video.niche_category ?? "") ?? 0) + (isVerified(video) ? VERIFIED_BOOST : 0),
    }))
    .sort((a, b) => b.score - a.score || a.video.id.localeCompare(b.video.id));

  const ranked: T[] = [];
  while (waiting.length > 0) {
    const recent = ranked.slice(-RECENT_PICKS);
    let best = 0;
    let bestScore = -Infinity;
    for (let i = 0; i < waiting.length; i++) {
      // Penalties only lower a score, so nothing further down can win.
      if (waiting[i].score <= bestScore) break;
      const { video, score } = waiting[i];
      let penalty = 0;
      for (const [back, shown] of recent.entries()) {
        if (shown.author === video.author) penalty += 1.5;
        if (shown.niche_category === video.niche_category) penalty += 0.3;
        if (back >= recent.length - 3 && shown.platform === video.platform) penalty += 0.12;
      }
      if (score - penalty > bestScore) {
        best = i;
        bestScore = score - penalty;
      }
    }
    ranked.push(...waiting.splice(best, 1).map((entry) => entry.video));
  }
  return ranked;
}
