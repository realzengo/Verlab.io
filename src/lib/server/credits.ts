import { createAdminClient } from "@/lib/supabase/admin";

export class InsufficientCreditsError extends Error {
  constructor() {
    super("Insufficient credits");
    this.name = "InsufficientCreditsError";
  }
}

/**
 * Reads the current credit balance. Uses the service-role client (same
 * rationale as usage.ts) so this can be called from trusted server code
 * without depending on the caller's own Supabase session.
 */
export async function getUserCredits(userId: string): Promise<number> {
  const admin = createAdminClient();
  const { data, error } = await admin.from("profiles").select("credits").eq("id", userId).single();

  if (error || !data) {
    throw new Error(error?.message ?? "Could not load credit balance");
  }

  return data.credits;
}

/** Longest any in-flight job can still charge (a two-stage Clone render). Older rows are dead. */
const RESERVATION_WINDOW_MS = 40 * 60 * 1000;

/**
 * The balance minus what jobs already running will charge when they finish.
 * Videos and voiceovers charge on completion, so checking the bare balance
 * let someone start ten jobs that each fit it, but not all together.
 */
export async function getAvailableCredits(userId: string): Promise<number> {
  const admin = createAdminClient();
  const since = new Date(Date.now() - RESERVATION_WINDOW_MS).toISOString();
  const [balance, videos, voiceovers] = await Promise.all([
    getUserCredits(userId),
    admin
      .from("video_generations")
      .select("credits_quoted")
      .eq("user_id", userId)
      .in("status", ["queued", "processing"])
      .is("credits_charged", null)
      .gte("created_at", since),
    admin.from("voiceover_generations").select("credits_quoted").eq("user_id", userId).eq("status", "generating").gte("created_at", since),
  ]);
  if (videos.error) console.error("[credits] couldn't read videos in flight:", videos.error);
  if (voiceovers.error) console.error("[credits] couldn't read voiceovers in flight:", voiceovers.error);

  const reserved = [...(videos.data ?? []), ...(voiceovers.data ?? [])].reduce((sum, row) => sum + Math.max(0, row.credits_quoted ?? 0), 0);
  return Math.max(0, balance - reserved);
}

/**
 * Deducts `amount` credits and logs a credit_transactions row, atomically,
 * via the deduct_credits() Postgres function (see
 * 20260722120001_credits_system.sql) — the balance check, decrement, and
 * ledger insert all happen in one statement so concurrent calls can't drive
 * the balance negative. Throws InsufficientCreditsError if the balance is
 * too low; the caller (an API route) should turn that into a 403.
 */
export async function deductCredits(
  userId: string,
  amount: number,
  feature: string,
  actionKey?: string
): Promise<number> {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error("amount must be a positive integer");
  }

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("deduct_credits", {
    p_user_id: userId,
    p_amount: amount,
    p_feature: feature,
    p_action_key: actionKey ?? null,
  });

  if (error) {
    if (error.message.includes("Insufficient credits")) {
      throw new InsufficientCreditsError();
    }
    throw new Error(error.message);
  }

  return data as number;
}

export interface ChargeResult {
  /** Credits actually charged. 0 means no DB call was made at all. */
  charged: number;
  /** New balance after the charge, or null when charged === 0. */
  newBalance: number | null;
}

/**
 * Higher-level charge primitive. The caller resolves `amount` from
 * src/lib/config/pricing.ts (a flat TOOL_CREDIT_COSTS lookup, or
 * getImageGenerationCost(...) for image generation) -- pricing.ts stays the
 * single source of truth for "how much does X cost", this file stays the
 * single source of truth for "how do we move credits".
 *
 * If amount is 0 (WASM video compression, or any future free action), this
 * returns immediately with NO database call, per the requirement that free
 * actions never touch Postgres.
 *
 * Propagates InsufficientCreditsError unchanged -- callers should catch it
 * and return a 402/403.
 */
export async function chargeUser(
  userId: string,
  amount: number,
  feature: string,
  actionKey: string
): Promise<ChargeResult> {
  if (amount === 0) {
    return { charged: 0, newBalance: null };
  }
  const newBalance = await deductCredits(userId, amount, feature, actionKey);
  return { charged: amount, newBalance };
}

/**
 * Charges for work that is finished but not handed over yet. An empty balance
 * still throws (the caller fails the job, so nothing is given away); any other
 * ledger problem is ours, so it's logged and the user keeps their result.
 */
export async function chargeOnDelivery(userId: string, amount: number, feature: string, actionKey: string): Promise<void> {
  try {
    await chargeUser(userId, amount, feature, actionKey);
  } catch (error) {
    if (error instanceof InsufficientCreditsError) throw error;
    console.error(`[credits] Failed to deduct for ${feature}:`, error);
  }
}

/**
 * Best-effort refund for charge-before-call routes -- used when the charge
 * succeeded but the underlying third-party call then failed outright (no
 * partial output, no value delivered). Never throws into the caller's
 * failure-handling path; a refund failure is logged only, same resilience
 * posture as the rest of this file's credit error handling.
 */
/**
 * Admin-only manual adjustment -- grants (positive delta) or removes
 * (negative delta) credits from a user's balance via the
 * admin_adjust_credits() RPC (see 20260724120000_credit_admin_grants.sql),
 * logging both the reason and the acting admin's email for an audit trail.
 * Removals are floor-checked the same way deductCredits() is; throws
 * InsufficientCreditsError if a negative delta would take the balance below
 * zero. Callers must have already verified the caller is an admin (e.g. via
 * getAdminEmailOrNull()) -- this function does not check that itself.
 */
export async function adjustCreditsAsAdmin(
  userId: string,
  delta: number,
  reason: string,
  adminEmail: string
): Promise<number> {
  if (!Number.isInteger(delta) || delta === 0) {
    throw new Error("delta must be a non-zero integer");
  }

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("admin_adjust_credits", {
    p_admin_email: adminEmail,
    p_user_id: userId,
    p_delta: delta,
    p_reason: reason,
  });

  if (error) {
    if (error.message.includes("Insufficient credits")) {
      throw new InsufficientCreditsError();
    }
    throw new Error(error.message);
  }

  return data as number;
}

/**
 * Generic "add credits + log a ledger row" primitive for grants that aren't
 * a charge-refund (e.g. promo code redemption) -- reuses refund_credits()
 * (see 20260723120000_credit_system_extensions.sql) since a promo grant and
 * a refund are structurally identical (increment balance, log a positive
 * transaction row); only the feature label differs. Throws on failure,
 * unlike refundUser() below which is best-effort.
 */
export async function grantCredits(userId: string, amount: number, feature: string, actionKey?: string): Promise<number> {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error("amount must be a positive integer");
  }

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("refund_credits", {
    p_user_id: userId,
    p_amount: amount,
    p_feature: feature,
    p_action_key: actionKey ?? null,
  });

  if (error) {
    throw new Error(error.message);
  }

  return data as number;
}

export async function refundUser(userId: string, amount: number, feature: string, actionKey: string): Promise<void> {
  if (amount <= 0) return;
  try {
    const admin = createAdminClient();
    const { error } = await admin.rpc("refund_credits", {
      p_user_id: userId,
      p_amount: amount,
      p_feature: feature,
      p_action_key: actionKey,
    });
    if (error) throw new Error(error.message);
  } catch (error) {
    console.error("[credits] Failed to refund credits:", error);
  }
}
