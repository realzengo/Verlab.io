import { NextRequest, NextResponse } from "next/server";
import type { VoiceoverSegment } from "../../route";
import { getModel, readStoredTtsSettings } from "@/lib/config/elevenlabs";
import { getVoiceoverSegmentCost } from "@/lib/config/pricing";
import { chargeUser, getAvailableCredits } from "@/lib/server/credits";
import { estimateDurationSeconds } from "@/lib/server/fal-elevenlabs-tts";
import { generateSpeechForVoice } from "@/lib/server/voice-resolution";
import { withApiLogging } from "@/lib/server/api-logging";
import { checkRateLimit, rateLimitedResponse } from "@/lib/server/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient, ensureBucket } from "@/lib/supabase/admin";
import { describeGenerationFailure } from "@/lib/server/generation-error";
import { requirePaidPlan } from "@/lib/server/subscription";

export const maxDuration = 120; // above the TTS call's own 90s timeout;

const STORAGE_BUCKET = "voiceovers";
const MAX_SEGMENT_CHARS = 1000;

interface AddSegmentRequestBody {
  text?: string;
}

// Generates and appends exactly one new segment to an already-completed
// generation -- the "+ Add Segment" button in the editor. Unlike the parent
// route's POST (which fans out many segments in the background via after()),
// this is a single Replicate call, fast enough to just await and respond.
async function handlePOST(request: NextRequest, { params }: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const { id } = await params;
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

  let body: AddSegmentRequestBody;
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
    return NextResponse.json({ error: "Can only add a segment to a completed generation" }, { status: 400 });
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

  const existingSegments: VoiceoverSegment[] = Array.isArray(row.segments) ? row.segments : [];

  try {
    const speech = await generateSpeechForVoice({
      text,
      voiceId: row.voice_id,
      settings,
      previousText: existingSegments[existingSegments.length - 1]?.text,
      userId: user.id,
    });
    const extension = speech.contentType.includes("wav") ? "wav" : "mp3";
    const audioPath = `${user.id}/${row.id}/${existingSegments.length}-${Date.now()}.${extension}`;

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

    // Read again: the speech took seconds, and another edit may have landed.
    const { data: latest } = await admin.from("voiceover_generations").select("segments").eq("id", row.id).eq("user_id", user.id).maybeSingle();
    const currentSegments: VoiceoverSegment[] = Array.isArray(latest?.segments) ? latest.segments : existingSegments;
    const newPosition = currentSegments.length;
    const newSegment: VoiceoverSegment = { index: newPosition, text, audioPath, durationSeconds: estimateDurationSeconds(text, settings.voiceSettings.speed) };
    const segments = [...currentSegments, newSegment];

    const { error: updateError } = await admin.from("voiceover_generations").update({ segments }).eq("id", row.id).eq("user_id", user.id);
    if (updateError) {
      // The audio is already uploaded, but the row was never updated to
      // point at it -- nothing else will ever reference audioPath, so it's
      // an orphan the moment this request fails. Clean it up before
      // reporting the error, same posture as every other Storage cleanup
      // call site in this file (best-effort, logged, non-blocking).
      const { error: cleanupError } = await admin.storage.from(STORAGE_BUCKET).remove([audioPath]);
      if (cleanupError) console.error("[generate-voiceover/segments] Failed to remove orphaned storage object:", cleanupError);
      throw new Error(updateError.message);
    }

    try {
      await chargeUser(user.id, cost, "Voiceover Generation", `voiceover.${row.voice_id}.add_segment`);
    } catch (creditError) {
      console.error("[credits] Failed to deduct for added voiceover segment:", creditError);
    }

    return NextResponse.json({ segment: newSegment, position: newPosition });
  } catch (error) {
    return NextResponse.json({ error: describeGenerationFailure("generate-voiceover/segments", error).error_message }, { status: 500 });
  }
}

export const POST = withApiLogging("/api/generate-voiceover/[id]/segments", handlePOST);
