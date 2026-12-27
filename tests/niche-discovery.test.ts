import assert from "node:assert/strict";
import { test } from "node:test";
import { DISCOVERY_PHRASES, isWorthSaving, nicheLift, rankRising, risingScore, videoLength, type ScoredVideo } from "@/lib/niche-discovery";
import { isVerifiedFaceless } from "@/lib/server/niche-rising-feed";
import { NICHE_ORDER } from "@/lib/niches-catalog";
import type { AnalyzedTranscript } from "@/lib/types";

const NOW = Date.parse("2026-12-27T12:00:00Z");
let next = 0;
const video = (change: Partial<ScoredVideo> & { days?: number } = {}): ScoredVideo => {
  const { days = 3, ...rest } = change;
  return { id: `yt_${next++}`, platform: "youtube", author: `a${next}`, view_count: 200_000, follower_count: 20_000, niche_category: "History", posted_at: new Date(NOW - days * 86_400_000).toISOString(), ...rest };
};
const none = () => false;

test("every niche has phrases to search for", () => {
  for (const niche of NICHE_ORDER) assert.ok(DISCOVERY_PHRASES[niche].length >= 2, niche);
});

test("the id tells a long video from a Short", () => {
  assert.equal(videoLength("ytl_abc"), "long");
  assert.equal(videoLength("yt_ltl_abc"), "short");
  assert.equal(videoLength("7391"), "short");
});

test("small, giant and ordinary videos are not saved", () => {
  assert.equal(isWorthSaving({ id: "yt_a", viewCount: 14_000, followerCount: 10 }), false);
  assert.equal(isWorthSaving({ id: "ytl_a", viewCount: 14_000, followerCount: 10 }), true);
  assert.equal(isWorthSaving({ id: "yt_a", viewCount: 9_000_000, followerCount: 16_000_000 }), false);
  assert.equal(isWorthSaving({ id: "yt_a", viewCount: 40_000, followerCount: 900_000 }), false);
  assert.equal(isWorthSaving({ id: "yt_a", viewCount: 40_000, followerCount: 0 }), true);
});

test("fresh, fast and bigger than its channel scores higher", () => {
  assert.ok(risingScore(video({ days: 2 }), NOW) > risingScore(video({ days: 40 }), NOW));
  assert.ok(risingScore(video({ follower_count: 1_000 }), NOW) > risingScore(video({ follower_count: 1_000_000 }), NOW));
  assert.ok(Number.isFinite(risingScore(video({ posted_at: null }), NOW)));
});

test("a niche speeding up more than the others is lifted", () => {
  const niche = (name: string, recent: number) => [...Array(5)].flatMap(() => [video({ niche_category: name, days: 5, view_count: recent }), video({ niche_category: name, days: 40 })]);
  const lift = nicheLift([...niche("History", 900_000), ...niche("Crime", 50_000)], NOW);
  assert.ok(lift.get("History")! > 0 && lift.get("Crime")! < 0);
  assert.equal(nicheLift([video()], NOW).size, 0);
});

test("ranking keeps every video once and is stable", () => {
  const list = [...Array(40)].map((_, i) => video({ days: 1 + (i % 9), author: `x${i % 5}` }));
  const ranked = rankRising(list, NOW, none);
  assert.deepEqual(ranked.map((v) => v.id).sort(), list.map((v) => v.id).sort());
  assert.deepEqual(rankRising([...list].reverse(), NOW, none).map((v) => v.id), ranked.map((v) => v.id));
});

test("one creator does not fill the top", () => {
  const loud = [...Array(6)].map(() => video({ author: "loud", view_count: 400_000 }));
  const others = [...Array(6)].map(() => video());
  const top = rankRising([...loud, ...others], NOW, none).slice(0, 6);
  assert.ok(top.filter((v) => v.author === "loud").length <= 2);
});

test("checked faceless videos come first", () => {
  const good = video({ days: 10 });
  assert.equal(rankRising([video(), good, video()], NOW, (v) => v.id === good.id)[0].id, good.id);
});

test("a verdict passes only when faceless, well made and English", () => {
  const verdict: AnalyzedTranscript = { status: "analyzed", method: "frames", niche: "History", is_faceless: true, confidence: 90, format_tags: [], summary: "", reasoning: "", analyzed_at: "", model: "", quality: 4, english: true };
  const pass = (change: Partial<AnalyzedTranscript>) => isVerifiedFaceless({ transcript_analysis: { ...verdict, ...change } });
  assert.equal(pass({}), true);
  assert.equal(pass({ is_faceless: false }), false);
  assert.equal(pass({ quality: 2 }), false);
  assert.equal(pass({ english: false }), false);
  assert.equal(pass({ quality: undefined, english: undefined }), true);
  assert.equal(isVerifiedFaceless({ transcript_analysis: null }), false);
});
