import { NextRequest, NextResponse } from "next/server";
import type { VoiceoverSegment } from "../../../route";
import { getModel, readStoredTtsSettings } from "@/lib/config/elevenlabs";
import { getVoiceoverSegmentCost } from "@/lib/config/pricing";
import { chargeUser, getAvailableCredits } from "@/lib/server/credits";
import { estimateDurationSeconds } from "@/lib/server/fal-elevenlabs-tts";
import { generateSpeechForVoice } from "@/lib/server/voice-resolution";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient, ensureBucket } from "@/lib/supabase/admin";
import { checkRateLimit, rateLimitedResponse } from "@/lib/server/rate-limit";
import { isOwnStoragePath } from "@/lib/server/storage-paths";
import { withApiLogging } from "@/lib/server/api-logging";
import { serverError } from "@/lib/server/api-error";
import { describeGenerationFailure } from "@/lib/server/generation-error";
import { requirePaidPlan } from "@/lib/server/subscription";

// Signed-URL playback, same pattern as /api/library/video/[id]: the
// voiceovers Storage bucket is private, so this is the only way a segment's
// audio bytes become reachable. `index` is the segment's position in the
// row's `segments` array (matches /api/library/image/[id]/[index]'s
// convention), not the `index` field persisted inside each segment object.
export const maxDuration = 120; // above the TTS call's own 90s timeout

const STORAGE_BUCKET = "voiceovers";
const SIGNED_URL_TTL_SECONDS = 10 * 60;
const MAX_SEGMENT_CHARS = 1000;

interface RegenerateSegmentRequestBody {
  text?: string;
}

async function loadRowSegments(
  supabase: Awaited<ReturnType<typeof createClient>>,
  id: string,
  userId: string
): Promise<VoiceoverSegment[] | null> {
  const { data } = await supabase.from("voiceover_generations").select("segments").eq("id", id).eq("user_id", userId).maybeSingle();
  if (!data) return null;
  return Array.isArray(data.segments) ? data.segments : [];
}

async function handleGET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; index: string }> }
): Promise<NextResponse> {
  const { id, index } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const segments = await loadRowSegments(supabase, id, user.id);
  const segment = segments?.[Number(index)];
  if (!segment || !isOwnStoragePath(user.id, segment.audioPath)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const admin = createAdminClient();
  const { data: signed, error } = await admin.storage.from(STORAGE_BUCKET).createSignedUrl(segment.audioPath, SIGNED_URL_TTL_SECONDS);

  if (error || !signed) {
    console.error("[generate-voiceover/segments] Failed to sign storage URL:", error);
    return NextResponse.json({ error: "Could not load audio" }, { status: 500 });
  }

  return NextResponse.redirect(signed.signedUrl);
}

async function handleDELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; index: string }> }
): Promise<NextResponse> {
  const { id, index } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const segments = await loadRowSegments(supabase, id, user.id);
  const targetIndex = Number(index);
  const segment = segments?.[targetIndex];
  if (!segments || !segment) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const remaining = segments.filter((_, i) => i !== targetIndex);

  const admin = createAdminClient();
  const { error: updateError } = await admin
    .from("voiceover_generations")
    .update({ segments: remaining })
    .eq("id", id)
    .eq("user_id", user.id);
  if (updateError) {
    return serverError("generate-voiceover/segments DELETE", updateError);
  }

  const { error: storageError } = isOwnStoragePath(user.id, segment.audioPath)
    ? await admin.storage.from(STORAGE_BUCKET).remove([segment.audioPath])
    : { error: null };
  // The row is already updated -- a leftover Storage object is an orphan to
  // clean up later, not a reason to report the delete as failed (same
  // posture as /api/library/video/[id]'s DELETE).
  if (storageError) console.error("[generate-voiceover/segments] Failed to remove storage object (non-fatal):", storageError);

  return NextResponse.json({ ok: true });
}

// Re-runs TTS for exactly one already-generated segment with edited text,
// replacing its audio in place -- the "Voiceover editor" tab's per-segment
// regenerate button. Same single-TTS-call posture as the sibling
// POST (add segment) in ../route.ts.
async function handlePATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; index: string }> }
): Promise<NextResponse> {
  const { id, index } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const planRequired = await requirePaidPlan(user);
  if (planRequired) return planRequired;

  if (!(await checkRateLimit(`voiceover-segment:${user.id}`, 20, 60))) {
    return rateLimitedResponse();
  }

  let body: RegenerateSegmentRequestBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const text = body.text?.trim();
  if (!text) {
    return NextResponse.json({ error: "text is required" }, { status: 400 });
  }
  if (text.length > MAX_SEGMENT_CHARS) {
    return NextResponse.json({ error: `text must be ${MAX_SEGMENT_CHARS} characters or fewer` }, { status: 400 });
  }

  const { data: row, error: fetchError } = await supabase
    .from("voiceover_generations")
    .select("id, status, voice_id, style_prompt, segments")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (fetchError || !row) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (row.status !== "completed") {
    return NextResponse.json({ error: "Can only regenerate a segment on a completed generation" }, { status: 400 });
  }

  const segments: VoiceoverSegment[] = Array.isArray(row.segments) ? row.segments : [];
  const targetIndex = Number(index);
  const target = segments[targetIndex];
  if (!target) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Rows from before the ElevenLabs switch have no stored ElevenLabs settings
  // and a Gemini voice id ("Kore") that ElevenLabs doesn't know.
  const settings = readStoredTtsSettings(row.style_prompt);
  if (!settings) {
    return NextResponse.json({ error: "This voiceover was made with an older voice engine -- generate it again to edit it" }, { status: 400 });
  }
  const costMultiplier = getModel(settings.modelId)?.costMultiplier ?? 1;

  const cost = getVoiceoverSegmentCost(text.length, costMultiplier);
  const balance = await getAvailableCredits(user.id);
  if (balance < cost) {
    return NextResponse.json({ error: "Insufficient credits" }, { status: 402 });
  }

  try {
    const speech = await generateSpeechForVoice({
      text,
      voiceId: row.voice_id,
      settings,
      previousText: segments[targetIndex - 1]?.text,
      nextText: segments[targetIndex + 1]?.text,
      userId: user.id,
    });
    const extension = speech.contentType.includes("wav") ? "wav" : "mp3";
    // Timestamped, distinct from the old path -- upload the new take before
    // touching the DB row or removing the old object, so a failed upload
    // never leaves the row pointing at audio that no longer exists.
    const audioPath = `${user.id}/${row.id}/${targetIndex}-${Date.now()}.${extension}`;

    const admin = createAdminClient();
    await ensureBucket(admin, STORAGE_BUCKET, {
      public: false,
      fileSizeLimit: 26214400,
      allowedMimeTypes: ["audio/mpeg", "audio/mp4", "audio/wav", "audio/x-wav"],
    });
    const { error: uploadError } = await admin.storage
      .from(STORAGE_BUCKET)
      .upload(audioPath, speech.bytes, { contentType: speech.contentType, upsert: true });
    if (uploadError) throw new Error(`Voiceover storage upload failed: ${uploadError.message}`);

    const updatedSegment: VoiceoverSegment = { index: targetIndex, text, audioPath, durationSeconds: estimateDurationSeconds(text, settings.voiceSettings.speed) };
    // Read again: the speech took seconds, and another edit may have moved or
    // removed segments. The old take's path is what identifies this one.
    const latest = (await loadRowSegments(supabase, row.id, user.id)) ?? [];
    const position = latest.findIndex((s) => s.audioPath === target.audioPath);
    if (position === -1) {
      await admin.storage.from(STORAGE_BUCKET).remove([audioPath]);
      return NextResponse.json({ error: "This segment was changed somewhere else. Reload and try again." }, { status: 409 });
    }
    const updatedSegments = latest.map((s, i) => (i === position ? updatedSegment : s));

    const { error: updateError } = await admin
      .from("voiceover_generations")
      .update({ segments: updatedSegments })
      .eq("id", row.id)
      .eq("user_id", user.id);
    if (updateError) {
      // The new take is already uploaded, but the row still points at the
      // old audioPath -- nothing will ever reference this new object, so
      // it's an orphan the moment this request fails. Clean it up before
      // reporting the error (the *old* object is untouched here, same as
      // the success path below only removing it once the row is confirmed
      // to point elsewhere).
      const { error: cleanupError } = await admin.storage.from(STORAGE_BUCKET).remove([audioPath]);
      if (cleanupError) console.error("[generate-voiceover/segments] Failed to remove orphaned storage object:", cleanupError);
      throw new Error(updateError.message);
    }

    if (isOwnStoragePath(user.id, target.audioPath) && target.audioPath !== audioPath) {
      const { error: removeError } = await admin.storage.from(STORAGE_BUCKET).remove([target.audioPath]);
      // The row already points at the new take -- an orphaned old object is
      // cleaned up later, same posture as handleDELETE above.
      if (removeError) console.error("[generate-voiceover/segments] Failed to remove old storage object (non-fatal):", removeError);
    }

    try {
      await chargeUser(user.id, cost, "Voiceover Generation", `voiceover.${row.voice_id}.regenerate_segment`);
    } catch (creditError) {
      console.error("[credits] Failed to deduct for regenerated voiceover segment:", creditError);
    }

    return NextResponse.json({ segment: updatedSegment });
  } catch (error) {
    return NextResponse.json({ error: describeGenerationFailure("generate-voiceover/segments", error).error_message }, { status: 500 });
  }
}

export const GET = withApiLogging("/api/generate-voiceover/[id]/segments/[index]", handleGET);
export const DELETE = withApiLogging("/api/generate-voiceover/[id]/segments/[index]", handleDELETE);
export const PATCH = withApiLogging("/api/generate-voiceover/[id]/segments/[index]", handlePATCH);
