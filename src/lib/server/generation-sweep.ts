import { createAdminClient } from "@/lib/supabase/admin";

interface SweepableRow {
  id: string;
  status: string;
  error_message: string | null;
  created_at: string;
}

/**
 * Sweeps rows still sitting in one of `staleStatuses` past `staleMs` to
 * "failed" in place, mutating `rows` to match what was written -- shared by
 * the generate-image/generate-voiceover/generate-video list (and, for
 * image/voiceover, single-row) GET paths so a row stuck by a missed
 * background-job completion (redeploy, uncaught crash, a hard maxDuration
 * kill) gets reconciled no matter which route last touched it. `rows` must
 * already be scoped to the caller: the write uses the service role.
 */
export async function sweepStaleRows<T extends SweepableRow>(
  table: string,
  rows: T[],
  staleStatuses: readonly string[],
  staleMs: number
): Promise<void> {
  const staleIds = rows
    .filter((row) => staleStatuses.includes(row.status) && Date.now() - new Date(row.created_at).getTime() > staleMs)
    .map((row) => row.id);

  if (staleIds.length === 0) return;

  const timeoutMessage = "Generation timed out. Please try again.";
  // Only rows still in flight: one that finished since `rows` was read keeps its result.
  const { data: swept, error } = await createAdminClient()
    .from(table)
    .update({ status: "failed", error_message: timeoutMessage })
    .in("id", staleIds)
    .in("status", staleStatuses)
    .select("id");
  if (error) {
    console.error(`[generation-sweep] ${table}:`, error);
    return;
  }
  const sweptIds = new Set((swept ?? []).map((row) => row.id));
  for (const row of rows) {
    if (sweptIds.has(row.id)) {
      row.status = "failed";
      row.error_message = timeoutMessage;
    }
  }
}
