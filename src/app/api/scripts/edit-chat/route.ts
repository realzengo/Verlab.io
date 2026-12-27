import { NextRequest, NextResponse, after } from "next/server";
import { TOOL_CREDIT_COSTS } from "@/lib/config/pricing";
import { MODEL_CANDIDATES, buildEditSystemPrompt, streamScriptCandidate } from "@/lib/server/script-generation";
import { InsufficientCreditsError, chargeUser, refundUser } from "@/lib/server/credits";
import { withApiLogging } from "@/lib/server/api-logging";
import { checkRateLimit, rateLimitedResponse } from "@/lib/server/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { isSafeFreeText } from "@/lib/validation";
import { parseScriptOutput, splitIntoSegments, stripChangeSummary } from "@/lib/script-format";
import { checkRateLimit, rateLimitedResponse } from "@/lib/server/rate-limit";
import { requirePaidPlan } from "@/lib/server/subscription";

export const maxDuration = 300;

const CONTENT_MAX = 20000;
const INSTRUCTION_MAX = 2000;

interface EditChatRequestBody {
  scriptId?: string;
  content?: string;
  instruction?: string;
}

// Powers the "Ask AI to edit your script" panel in the script editor.
// Streams a full revised script back (same --- TITLE/SCRIPT/METRICS ---
// envelope as /api/generate-script, per buildEditSystemPrompt) and, once
// complete, persists it to the originating row so the edit survives a
// refresh -- mirrors generate-script's charge-before-stream/refund-on-total-
// failure pattern.
async function handlePOST(request: NextRequest): Promise<Response> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const planRequired = await requirePaidPlan(user);
  if (planRequired) return planRequired;

  if (!(await checkRateLimit(`script-edit:${user.id}`, 20, 60))) {
    return rateLimitedResponse();
  }

  let body: EditChatRequestBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const scriptId = body.scriptId?.trim();
  const content = body.content?.trim();
  const instruction = body.instruction?.trim();

  if (!scriptId) {
    return NextResponse.json({ error: "scriptId is required" }, { status: 400 });
  }
  if (!content) {
    return NextResponse.json({ error: "content is required" }, { status: 400 });
  }
  if (!instruction) {
    return NextResponse.json({ error: "instruction is required" }, { status: 400 });
  }
  if (!isSafeFreeText(content, CONTENT_MAX)) {
    return NextResponse.json({ error: `content must be ${CONTENT_MAX} characters or fewer and contain no control characters or HTML tags` }, { status: 400 });
  }
  if (!isSafeFreeText(instruction, INSTRUCTION_MAX)) {
    return NextResponse.json({ error: `instruction must be ${INSTRUCTION_MAX} characters or fewer and contain no control characters or HTML tags` }, { status: 400 });
  }

  try {
    await chargeUser(user.id, TOOL_CREDIT_COSTS.script.edit, "Script Edit", "script.edit");
  } catch (creditError) {
    if (creditError instanceof InsufficientCreditsError) {
      return NextResponse.json({ error: "Insufficient credits" }, { status: 402 });
    }
    throw creditError;
  }

  // Same persisted reference material buildSystemPrompt used for the
  // original draft (see script_reference_files: one SOP row, up to
  // MAX_TRANSCRIPTS_PER_USER transcript rows) -- kept in the loop here so
  // AI-driven edits stay in the creator's established voice instead of
  // drifting toward generic phrasing. RLS scopes this to the caller's own
  // rows, same as /api/script-references's GET.
  const { data: referenceRows } = await supabase
    .from("script_reference_files")
    .select("kind, content");

  const sop = referenceRows?.find((row) => row.kind === "sop")?.content?.trim() || "No SOP provided.";
  const transcriptContents = (referenceRows ?? [])
    .filter((row) => row.kind === "transcript")
    .map((row) => row.content.trim())
    .filter(Boolean);
  const transcripts = transcriptContents.length > 0 ? transcriptContents.join("\n\n---\n\n") : "No transcripts provided.";

  const segments = splitIntoSegments(parseScriptOutput(content).script);
  const systemPrompt = buildEditSystemPrompt(content, segments, sop, transcripts);
  const encoder = new TextEncoder();

  // Same as generate-script: the response only mirrors the edit, so leaving
  // the page mid-stream still saves what was paid for.
  let client: ReadableStreamDefaultController<Uint8Array> | null = null;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      client = controller;
    },
    cancel() {
      client = null;
    },
  });

  function send(text: string) {
    try {
      client?.enqueue(encoder.encode(text));
    } catch {
      client = null;
    }
  }

  function finish(error?: Error) {
    try {
      if (error) client?.error(error);
      else client?.close();
    } catch {
      // Already closed by a disconnect.
    }
    client = null;
  }

  const edit = (async () => {
    let fullText = "";

    for (const candidate of MODEL_CANDIDATES) {
      try {
        for await (const chunk of streamScriptCandidate(candidate, systemPrompt, [{ role: "user", content: instruction }])) {
          fullText += chunk;
          send(chunk);
        }

        // Strip the trailing CHANGES: line before persisting -- it's
        // chat-only commentary for the assistant bubble, not part of
        // the script envelope the history list's raw "Copy" reads.
        const { error } = await supabase
          .from("scripts")
          .update({ content: stripChangeSummary(fullText) })
          .eq("id", scriptId)
          .eq("user_id", user.id);
        if (error) console.error("scripts/edit-chat: failed to save edit", error);
        finish();
        return;
      } catch (error) {
        console.error(`scripts/edit-chat: ${candidate.label} failed`, error);

        if (fullText) {
          await refundUser(user.id, TOOL_CREDIT_COSTS.script.edit, "Script Edit refund", "script.edit");
          send("\n\n[Edit was interrupted due to an error. Please try again.]");
          finish();
          return;
        }
      }
    }

    await refundUser(user.id, TOOL_CREDIT_COSTS.script.edit, "Script Edit refund", "script.edit");
    finish(new Error("All script-editing models are currently unavailable."));
  })();

  after(() => edit);

  return new Response(stream, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

export const POST = withApiLogging("/api/scripts/edit-chat", handlePOST);
