import { NextRequest, NextResponse } from "next/server";
import { TOOL_CREDIT_COSTS } from "@/lib/config/pricing";
import { getJob, regenerateOneCandidateInJob, resolveStatus } from "@/lib/server/niche-bend-job-store";
import { InsufficientCreditsError, chargeUser, refundUser } from "@/lib/server/credits";
import { createClient } from "@/lib/supabase/server";
import { withApiLogging } from "@/lib/server/api-logging";
import { GENERIC_GENERATION_ERROR } from "@/lib/server/generation-error";
import { checkRateLimit, rateLimitedResponse } from "@/lib/server/rate-limit";
import { requirePaidPlan } from "@/lib/server/subscription";

export const maxDuration = 300;

interface RegenerateCandidateRequestBody {
  jobId?: string;
  candidateId?: 1 | 2 | 3;
}

async function handlePOST(request: NextRequest): Promise<NextResponse> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const planRequired = await requirePaidPlan(user);
  if (planRequired) return planRequired;

  if (!(await checkRateLimit(`niche-bend-regenerate-candidate:${user.id}`, 15, 60))) {
    return rateLimitedResponse();
  }

  let body: RegenerateCandidateRequestBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { jobId, candidateId } = body;

  if (!jobId) {
    return NextResponse.json({ error: "jobId is required" }, { status: 400 });
  }

  if (candidateId !== 1 && candidateId !== 2 && candidateId !== 3) {
    return NextResponse.json({ error: "candidateId must be 1, 2, or 3" }, { status: 400 });
  }

  const job = await getJob(supabase, jobId);
  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  const currentStatus = resolveStatus(job).status;
  if (currentStatus !== "ready" && currentStatus !== "sop_ready") {
    return NextResponse.json({ error: "Job is not ready yet" }, { status: 409 });
  }

  try {
    await chargeUser(
      user.id,
      TOOL_CREDIT_COSTS.nicheBend.regenerateCandidate,
      "Regenerate Candidate",
      "niche_bend.regenerate_candidate"
    );
  } catch (creditError) {
    if (creditError instanceof InsufficientCreditsError) {
      return NextResponse.json({ error: "Insufficient credits" }, { status: 402 });
    }
    throw creditError;
  }

  try {
    await regenerateOneCandidateInJob(supabase, job, candidateId);
  } catch (error) {
    await refundUser(
      user.id,
      TOOL_CREDIT_COSTS.nicheBend.regenerateCandidate,
      "Regenerate Candidate refund",
      "niche_bend.regenerate_candidate"
    );
    if (error instanceof Error && (error.message === "Invalid candidateId" || error.message === "Job is not ready yet")) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("[niche-bend/regenerate-candidate]", error);
    return NextResponse.json({ error: GENERIC_GENERATION_ERROR }, { status: 502 });
  }

  const updatedJob = await getJob(supabase, jobId);
  return NextResponse.json(resolveStatus(updatedJob!));
}

export const POST = withApiLogging("/api/niche-bend/regenerate-candidate", handlePOST);
