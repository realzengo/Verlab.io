import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { logActivity } from "@/lib/server/usage";

// When an AI provider's prepaid balance runs out (or its key stops working),
// every job on it fails until someone tops it up. This puts one line per hour
// in the admin activity feed, and the admin status card shows it as critical.

const ACTOR = "provider-status";
const LOG_EVERY_MS = 60 * 60 * 1000;
/** No new failure for this long: topped up, or nobody is using the tool. */
const ACTIVE_MS = 3 * 60 * 60 * 1000;

/** A provider refusing work because of our account, not the user's request. */
const PROVIDER_ACCOUNT_PATTERN =
  /exhausted balance|user is locked|insufficient (credits?|balance|funds)|out of credits?|credit balance is too low|payment required|billing (hard )?limit|invalid api key|invalid_api_key/i;

export function isProviderAccountError(raw: string): boolean {
  return PROVIDER_ACCOUNT_PATTERN.test(raw);
}

async function record(tool: string, detail: string): Promise<void> {
  const message = `Provider refused work for ${tool}: ${detail.slice(0, 160)}`;
  try {
    const { data } = await createAdminClient()
      .from("activity_log")
      .select("id")
      .eq("actor", ACTOR)
      .like("message", `Provider refused work for ${tool}:%`)
      .gte("created_at", new Date(Date.now() - LOG_EVERY_MS).toISOString())
      .limit(1);
    if (data && data.length > 0) return;
  } catch {
    // Can't tell -- a duplicate line beats a missed outage.
  }
  await logActivity({ type: "system", message, actor: ACTOR });
}

/** Fire and forget; never throws. `tool` is the internal context, e.g. "generate-voiceover". */
export function reportProviderOutage(tool: string, detail: string): void {
  console.error(`[provider-alerts] ${tool}: ${detail}`);
  const run = () => record(tool, detail).catch((error) => console.error("[provider-alerts] couldn't record:", error));
  // Loaded lazily: the render worker bundles this file too, and next/server
  // can't start outside Next. There (or outside a request) it just runs.
  void import("next/server").then(({ after }) => after(run)).catch(run);
}

/** For the admin status card: the latest outage that still looks current. */
export async function activeProviderOutage(): Promise<{ message: string; since: string } | null> {
  const { data, error } = await createAdminClient()
    .from("activity_log")
    .select("message, created_at")
    .eq("actor", ACTOR)
    .gte("created_at", new Date(Date.now() - ACTIVE_MS).toISOString())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle<{ message: string; created_at: string }>();
  if (error) throw new Error(error.message);
  return data ? { message: data.message, since: data.created_at } : null;
}
