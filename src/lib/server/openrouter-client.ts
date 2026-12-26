import "server-only";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

// OpenRouter's OpenAI-compatible endpoint. Reads OPENROUTER_API_KEY from the
// environment. Model IDs are OpenRouter slugs ("provider/model") -- see
// https://openrouter.ai/models for the catalog.
const openrouter = createOpenAICompatible({
  name: "openrouter",
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
  // The generic OpenAI-compatible provider only sends response_format when
  // told the backend supports it -- otherwise generateObject's structured
  // calls fail outright.
  supportsStructuredOutputs: true,
});

// Perplexity's Sonar models are natively search-grounded (no ":online"
// suffix trick needed) -- purpose-built for "what's trending right now"
// research, replacing Gemini's googleSearch-grounded pass in niche-trend-ai.ts.
export const NICHE_TREND_RESEARCH_MODEL = "perplexity/sonar";
export const nicheTrendResearchModel = openrouter(NICHE_TREND_RESEARCH_MODEL);

// Plain instruct model with reliable JSON mode, for passes that don't need
// search grounding: script generation, niche-bend SOP/candidate extraction,
// transcript translation, and niche-report schema extraction/fallback.
// DeepSeek V3.2 -- best cost/quality tradeoff for creative script writing on
// OpenRouter as of this writing (~$0.27/$0.40 per MTok in/out vs. GPT-4o
// mini's ~$0.15/$0.60, with noticeably stronger prose and instruction
// following for narrative/hook-driven copy).
export const OPENROUTER_INSTRUCT_MODEL = "deepseek/deepseek-v3.2";
export const openrouterInstructModel = openrouter(OPENROUTER_INSTRUCT_MODEL);

export const OPENROUTER_MAX_OUTPUT_TOKENS = 16000;

// Niche Bending's analysis pass: reading a channel's real top videos and
// transcripts into its format and the 3 niche-bend candidates (and
// regenerating those). That read decides how good a bend is, so it gets
// Claude Opus 5.5 ($4/$20 per MTok on OpenRouter, checked 2026-12-14);
// OPENROUTER_INSTRUCT_MODEL takes over if the call fails, and still writes
// the SOP. Thinking is always on for this model; effort sets its depth.
export const NICHE_BEND_ANALYSIS_MODEL = "anthropic/claude-opus-5.5";
export const nicheBendAnalysisModel = openrouter(NICHE_BEND_ANALYSIS_MODEL);
export const NICHE_BEND_ANALYSIS_EFFORT = "medium";

// Google Gemini Flash via OpenRouter -- fast, cheap structured-output
// classification pass for the Niche Finder's per-video niche/faceless
// verdict (see lib/server/niche-video-enrichment.ts). Kept distinct from
// OPENROUTER_INSTRUCT_MODEL because this call is high-volume/low-latency
// (one per scraped video) rather than a creative-writing pass.
// Originally gemini-flash-1.5, which OpenRouter has since retired --
// google/gemini-2.5-flash is the current pinned equivalent (checked against
// GET https://openrouter.ai/api/v1/models on 2026-08-08; the catalog now
// goes up to gemini-3.6-flash, but 2.5 is the long-stable, well-established
// tier rather than the newest/least-proven one).
export const FACELESS_CLASSIFIER_MODEL = "google/gemini-2.5-flash";
export const facelessClassifierModel = openrouter(FACELESS_CLASSIFIER_MODEL);

// Same Gemini Flash tier, for the image dialogs' one-click "Enhance" prompt
// rewrite (/api/generate-image/enhance) -- the user is waiting on it, so
// latency matters more than prose quality.
export const PROMPT_ENHANCE_MODEL = "google/gemini-2.5-flash";
export const promptEnhanceModel = openrouter(PROMPT_ENHANCE_MODEL);

// The Clipping tool's viral-moment pass reads a whole long-form transcript
// (up to 3 hours, ~80k tokens) and its picks are the product, so it gets the
// strongest editor: Claude Sonnet 5.5 ($2/$10 per MTok on OpenRouter,
// checked 2026-11-06). Gemini 3.8 Flash takes over if that call fails.
export const CLIP_MOMENTS_MODEL = "anthropic/claude-sonnet-5.5";
export const clipMomentsModel = openrouter(CLIP_MOMENTS_MODEL);
export const CLIP_MOMENTS_FALLBACK_MODEL = "google/gemini-3.8-flash";
export const clipMomentsFallbackModel = openrouter(CLIP_MOMENTS_FALLBACK_MODEL);
