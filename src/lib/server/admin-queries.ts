import type { SupabaseClient, User } from "@supabase/supabase-js";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { PRICING_PLANS } from "@/lib/mock/pricing";
import { CANCELLATION_REASONS } from "@/lib/cancellation";
import { JOB_TYPE_LABEL } from "@/components/admin/job-labels";
import { formatCurrency } from "@/lib/utils";
import type {
  ActivityLogEntry,
  AdminTeamMember,
  AdminToolKey,
  AdminUser,
  ApiEndpointHealth,
  ApiProvider,
  CreditsAdminUser,
  CreditsOverview,
  FailedPayment,
  FailedPaymentKind,
  FeatureFlag,
  AdminUserStatus,
  PlanDistribution,
  PricingPlan,
  PromoCode,
  RevenueData,
  RevenueTransaction,
  SignupPoint,
  SystemJob,
  SystemJobStatus,
  SystemJobType,
  ToolTone,
  ToolUsageShare,
  UsagePoint,
} from "@/lib/types";

// Real, DB-backed replacements for src/lib/mock/admin.ts. Revenue/MRR/churn
// (getRevenueData below) is driven by the billing_transactions ledger the
// billing webhook writes (src/lib/server/billing/sync.ts) and the profiles'
// subscription columns -- real numbers, honestly zero until the first
// payment lands (see PADDLE_WEBHOOK_SECRET).

const TOOL_LABELS: Record<AdminToolKey, string> = {
  bend: "Niche Bending",
  niches: "Niche Finder",
  transcripts: "Transcripts",
  downloader: "Downloader",
  mcp: "MCP",
  image: "Image Generator",
  video: "Video Generator",
  voiceover: "Voiceover Generator",
};

const TOOL_TONES: Record<AdminToolKey, ToolTone> = {
  bend: "violet",
  niches: "blue",
  transcripts: "amber",
  downloader: "green",
  mcp: "rose",
  image: "sky",
  video: "orange",
  voiceover: "green",
};

const PLAN_LABEL: Record<string, string> = { free: "Free", core: "Core", pro: "Pro", scale: "Scale" };
const PLAN_TONE: Record<string, ToolTone> = { free: "sky", core: "sky", pro: "blue", scale: "violet" };

const CANCELLATION_REASON_TONE: Record<string, ToolTone> = {
  switching: "sky",
  too_expensive: "amber",
  missing_features: "violet",
  technical_issues: "rose",
  bad_experience: "orange",
  other: "green",
};

// Subscriptions still collecting revenue (or in the past_due grace window) --
// see src/proxy.ts's PAST_DUE_GRACE_MS for why past_due keeps counting.
const PAYING_STATUSES = new Set(["active", "past_due"]);

/**
 * Users whose current subscription has actually been charged. A status alone
 * isn't money: a 100%-off promo leaves a membership "active" or "trialing"
 * with nothing ever billed, and a past payment on an older, canceled
 * membership (the owner's August test) doesn't make today's free one paid.
 * So a user counts only when the membership on their profile has at least
 * one payment above zero. Every payment is logged with its subscription in
 * billing_transactions by the billing webhook.
 */
// Wrapped in React's cache(): one admin render often reaches this from
// several queries (the overview did four times), and it should cost one read.
const getPaidUserIds = cache(async (): Promise<Set<string>> => {
  const admin = createAdminClient();
  const [{ data: payments }, { data: profiles }] = await Promise.all([
    selectAllRows<{ subscription_id: string | null }>((from, to, opts) =>
      admin
        .from("billing_transactions")
        .select("id, subscription_id", opts)
        .eq("kind", "payment")
        .gt("amount", 0)
        .not("subscription_id", "is", null)
        .order("id")
        .range(from, to),
    ),
    selectAllRows((from, to, opts) =>
      admin.from("profiles").select("id, subscription_id", opts).not("subscription_id", "is", null).order("id").range(from, to),
    ),
  ]);

  const chargedSubscriptions = new Set(payments.map((row) => row.subscription_id).filter((id): id is string => !!id));

  return new Set(
    (profiles as { id: string; subscription_id: string }[])
      .filter((p) => chargedSubscriptions.has(p.subscription_id))
      .map((p) => p.id),
  );
});

function last30Days(): string[] {
  const days: string[] = [];
  const today = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setUTCDate(d.getUTCDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }
  return days;
}

// Every auth account, read once per render (cache()) however many admin
// queries ask for it. GoTrue serves at most 1000 per page; the first page
// reports the total, so the rest are fetched side by side instead of one
// after another -- six sequential ~450ms pages at 5k accounts became two
// round trips.
const AUTH_PAGE_SIZE = 1000;
const listAllUsers = cache(async (): Promise<User[]> => {
  const admin = createAdminClient();
  const fetchPage = async (page: number) =>
    (await admin.auth.admin.listUsers({ page, perPage: AUTH_PAGE_SIZE })).data;

  const first = await fetchPage(1);
  const users: User[] = [...(first?.users ?? [])];
  if (users.length < AUTH_PAGE_SIZE) return users;

  const knownPages = first && "total" in first && first.total ? Math.ceil(first.total / AUTH_PAGE_SIZE) : 1;
  const rest = await Promise.all(Array.from({ length: Math.max(knownPages - 1, 0) }, (_, i) => fetchPage(i + 2)));
  for (const page of rest) users.push(...(page?.users ?? []));

  // Accounts created while the pages were in flight can push a full last
  // page; keep going one page at a time until a short one.
  let lastBatch = rest.length ? (rest[rest.length - 1]?.users.length ?? 0) : AUTH_PAGE_SIZE;
  for (let page = knownPages + 1; lastBatch === AUTH_PAGE_SIZE; page++) {
    const batch = (await fetchPage(page))?.users ?? [];
    users.push(...batch);
    lastBatch = batch.length;
  }
  return users;
});

/** Total auth accounts, without reading them: listUsers reports the total. */
async function countAuthUsers(): Promise<number> {
  const { data } = await createAdminClient().auth.admin.listUsers({ page: 1, perPage: 1 });
  if (data && "total" in data && typeof data.total === "number") return data.total;
  return (await listAllUsers()).length;
}

/** Emails for a handful of accounts. A short list is looked up by id, which
 * beats paging through every account just to label a few rows. */
async function getEmailsById(ids: string[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids.filter(Boolean))];
  if (unique.length > 25) return new Map((await listAllUsers()).map((u) => [u.id, u.email ?? "N/A"]));
  const admin = createAdminClient();
  const found = await Promise.all(
    unique.map(async (id) => [id, (await admin.auth.admin.getUserById(id)).data.user?.email ?? "N/A"] as const),
  );
  return new Map(found);
}

// PostgREST caps every select at 1000 rows, which silently truncated the
// admin counts once profiles passed 1000 -- page through to the end. The
// first page also asks for the exact row count, so every remaining page is
// fetched in parallel rather than one round trip after another. The query
// must be ordered on a unique column so pages don't overlap, and must pass
// `opts` through to its .select() so the count can be requested.
const PAGE_SIZE = 1000;
type PageOpts = { count?: "exact" };
async function selectAllRows<T>(
  page: (from: number, to: number, opts: PageOpts) => PromiseLike<{ data: T[] | null; error: unknown; count?: number | null }>,
): Promise<{ data: T[] }> {
  const first = await page(0, PAGE_SIZE - 1, { count: "exact" });
  if (first.error) throw first.error;
  const rows: T[] = [...(first.data ?? [])];
  if (rows.length < PAGE_SIZE) return { data: rows };

  const total = first.count ?? 0;
  const offsets: number[] = [];
  for (let from = PAGE_SIZE; from < total; from += PAGE_SIZE) offsets.push(from);
  const rest = await Promise.all(offsets.map((from) => page(from, from + PAGE_SIZE - 1, {})));
  let lastLength = rest.length ? PAGE_SIZE : rows.length;
  for (const result of rest) {
    if (result.error) throw result.error;
    rows.push(...(result.data ?? []));
    lastLength = result.data?.length ?? 0;
  }

  // Rows inserted after the count can leave a full last page; read on.
  for (let from = PAGE_SIZE * (offsets.length + 1); lastLength === PAGE_SIZE; from += PAGE_SIZE) {
    const { data, error } = await page(from, from + PAGE_SIZE - 1, {});
    if (error) throw error;
    rows.push(...(data ?? []));
    lastLength = data?.length ?? 0;
  }
  return { data: rows };
}

interface ProfileRow {
  id: string;
  full_name: string | null;
  plan: string | null;
  subscription_status: string | null;
  subscription_period: string | null;
  credits: number;
}

/** Every profile, read once per render however many queries need it. */
const getAllProfiles = cache(async (): Promise<ProfileRow[]> => {
  const admin = createAdminClient();
  const { data } = await selectAllRows<ProfileRow>((from, to, opts) =>
    admin
      .from("profiles")
      .select("id, full_name, plan, subscription_status, subscription_period, credits", opts)
      .order("id")
      .range(from, to),
  );
  return data;
});

/** Only the profiles that have ever subscribed -- a handful, where the full
 * table is thousands. Every revenue and plan-mix figure lives in this set:
 * an account without a subscription status is on the free tier by definition. */
const getSubscriberProfiles = cache(async () => {
  const admin = createAdminClient();
  const { data } = await selectAllRows<Pick<ProfileRow, "id" | "plan" | "subscription_status" | "subscription_period">>(
    (from, to, opts) =>
      admin
        .from("profiles")
        .select("id, plan, subscription_status, subscription_period", opts)
        .not("subscription_status", "is", null)
        .order("id")
        .range(from, to),
  );
  return data;
});

const getAdminPlanDefinitions = cache(() => getPlanDefinitions(createAdminClient()));

/** A row count without the rows (HEAD + count=exact). */
function countQuery(table: string) {
  return createAdminClient().from(table).select("*", { count: "exact", head: true });
}
async function countRows(table: string, filter: (q: ReturnType<typeof countQuery>) => ReturnType<typeof countQuery> = (q) => q) {
  const { count, error } = await filter(countQuery(table));
  if (error) throw error;
  return count ?? 0;
}

export async function getSignupSeries(): Promise<SignupPoint[]> {
  const admin = createAdminClient();
  const since = new Date();
  since.setUTCDate(since.getUTCDate() - 29);

  const { data } = await selectAllRows((from, to, opts) =>
    admin.from("profiles").select("created_at", opts).gte("created_at", since.toISOString()).order("id").range(from, to),
  );

  const days = last30Days();
  const counts = new Map(days.map((d) => [d, 0]));
  for (const row of data ?? []) {
    const day = (row.created_at as string).slice(0, 10);
    if (counts.has(day)) counts.set(day, (counts.get(day) ?? 0) + 1);
  }
  // "trials" has no meaning without billing — always 0.
  return days.map((date) => ({ date, signups: counts.get(date) ?? 0, trials: 0 }));
}

export async function getUsageData(): Promise<{ series: UsagePoint[]; share: ToolUsageShare[] }> {
  const admin = createAdminClient();
  const since = new Date();
  since.setUTCDate(since.getUTCDate() - 29);

  const { data } = await selectAllRows((from, to, opts) =>
    admin.from("usage_events").select("tool, created_at", opts).gte("created_at", since.toISOString()).order("id").range(from, to),
  );

  const days = last30Days();
  const byDay = new Map(
    days.map((d) => [d, { bend: 0, niches: 0, transcripts: 0, downloader: 0, mcp: 0, image: 0, video: 0, voiceover: 0 }])
  );
  const totals: Record<AdminToolKey, number> = {
    bend: 0,
    niches: 0,
    transcripts: 0,
    downloader: 0,
    mcp: 0,
    image: 0,
    video: 0,
    voiceover: 0,
  };

  for (const row of data ?? []) {
    const day = (row.created_at as string).slice(0, 10);
    const tool = row.tool as AdminToolKey;
    const bucket = byDay.get(day);
    if (bucket) bucket[tool] += 1;
    totals[tool] += 1;
  }

  const series = days.map((date) => ({ date, ...byDay.get(date)! }));
  const share: ToolUsageShare[] = (Object.keys(totals) as AdminToolKey[]).map((tool) => ({
    tool,
    label: TOOL_LABELS[tool],
    count: totals[tool],
    tone: TOOL_TONES[tool],
  }));

  return { series, share };
}

// Subscription states where the account is actually on its plan tier right
// now. profiles.plan defaults to "core" at signup and keeps its last paid
// value after a lapse (see displayPlan() below), so the tier only counts
// while one of these holds -- every other account is on the free tier.
const LIVE_PLAN_STATUSES = new Set(["active", "trialing", "past_due"]);

export async function getPlanDistribution(): Promise<PlanDistribution[]> {
  // Only subscribers can be on a paid tier, so read those few and count the
  // rest as free rather than pulling every profile row.
  const [subscribers, totalProfiles, paidUserIds] = await Promise.all([
    getSubscriberProfiles(),
    countRows("profiles"),
    getPaidUserIds(),
  ]);

  const counts: Record<string, number> = { free: 0, core: 0, pro: 0, scale: 0 };
  let onPaidTier = 0;
  for (const row of subscribers) {
    if (!LIVE_PLAN_STATUSES.has(row.subscription_status ?? "") || !paidUserIds.has(row.id)) continue;
    const tier = row.plan ?? "core";
    counts[tier] = (counts[tier] ?? 0) + 1;
    onPaidTier++;
  }
  counts.free = Math.max(totalProfiles - onPaidTier, 0);

  return (["free", "core", "pro", "scale"] as const).map((plan) => ({
    plan,
    label: PLAN_LABEL[plan],
    count: counts[plan] ?? 0,
    tone: PLAN_TONE[plan],
  }));
}

export async function getActivityLog(limit = 10): Promise<ActivityLogEntry[]> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("activity_log")
    .select("id, type, message, actor, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);

  return (data ?? []).map((row) => ({
    id: row.id,
    type: row.type,
    message: row.message,
    actor: row.actor,
    timestamp: row.created_at,
  }));
}

// subscription_status values (see the profiles check constraint) -> the
// admin dashboard's coarser status. "suspended" is never
// written here -- it's an admin-applied moderation flag the UsersTable
// toggles client-side only, unrelated to billing state.
function mapSubscriptionStatus(status: string | null, paid: boolean): AdminUserStatus {
  // Never charged (a 100%-off promo, the owner's own test membership): the
  // admin treats it as a free account, whatever state billing holds it in.
  if (!paid) return "free";
  if (status === "active") return "active";
  if (status === "trialing") return "trialing";
  if (status === "past_due") return "past_due";
  // canceled, incomplete, incomplete_expired, unpaid, paused all mean a
  // subscription existed once; no status at all means the account has never
  // subscribed -- an admin credit grant doesn't change that, so it must not
  // read as "active" (see displayPlan() below for the matching plan-id fix).
  return status ? "canceled" : "free";
}

// profiles.plan defaults to "core" at signup and keeps its last paid value
// after a subscription lapses (see migrations/20260716120001_profiles.sql
// and applySubscription in billing/sync.ts) -- it does NOT mean the account
// is or ever was actually paying. An account with no subscription_status at
// all has never subscribed, including one that only ever received an admin
// credit grant (adjustCreditsAsAdmin only touches profiles.credits), so it
// must display as having no plan rather than the default "core" id.
function displayPlan(
  profile: { plan: string | null; subscription_status: string | null } | null | undefined,
  paid: boolean,
): AdminUser["plan"] {
  // Only a charged subscription makes a paid tier; see getPaidUserIds().
  if (!paid || !profile?.subscription_status) return "free";
  return (profile.plan as AdminUser["plan"] | null) ?? "core";
}

// Window for "active right now" -- there's no websocket presence channel in
// this app, so "live" is approximated from real recency signals (a session
// starting or a tool actually running), not a fabricated online/offline dot.
const ACTIVE_NOW_WINDOW_MS = 5 * 60 * 1000;

export async function getAdminUsers(): Promise<{ users: AdminUser[]; nowIso: string; activeNowCount: number }> {
  const admin = createAdminClient();
  const [authUsers, profiles, { data: usageRows }, planDefs, paidUserIds] = await Promise.all([
    listAllUsers(),
    getAllProfiles(),
    selectAllRows((from, to, opts) =>
      admin.from("usage_events").select("user_id, tool, created_at", opts).order("id").range(from, to),
    ),
    getAdminPlanDefinitions(),
    getPaidUserIds(),
  ]);

  const priceByPlan = new Map(planDefs.map((p) => [p.id, p.price]));
  const profileById = new Map(profiles.map((p) => [p.id, p]));
  const usageByUser = new Map<
    string,
    { bends: number; transcripts: number; downloads: number; apiCalls: number; lastEventAt: string }
  >();

  for (const row of usageRows ?? []) {
    const bucket = usageByUser.get(row.user_id) ?? {
      bends: 0,
      transcripts: 0,
      downloads: 0,
      apiCalls: 0,
      lastEventAt: row.created_at,
    };
    if (row.tool === "bend") bucket.bends += 1;
    else if (row.tool === "transcripts") bucket.transcripts += 1;
    else if (row.tool === "downloader") bucket.downloads += 1;
    else if (row.tool === "mcp") bucket.apiCalls += 1;
    if (row.created_at > bucket.lastEventAt) bucket.lastEventAt = row.created_at;
    usageByUser.set(row.user_id, bucket);
  }

  const now = Date.now();
  let activeNowCount = 0;

  const users: AdminUser[] = authUsers.map((u) => {
    const profile = profileById.get(u.id) as
      | { full_name: string | null; plan: string | null; subscription_status: string | null; subscription_period: string | null }
      | undefined;
    const usageEntry = usageByUser.get(u.id);
    const usage = {
      bends: usageEntry?.bends ?? 0,
      transcripts: usageEntry?.transcripts ?? 0,
      downloads: usageEntry?.downloads ?? 0,
      apiCalls: usageEntry?.apiCalls ?? 0,
    };
    const paid = paidUserIds.has(u.id);
    const status = mapSubscriptionStatus(profile?.subscription_status ?? null, paid);
    const price = priceByPlan.get((profile?.plan as "core" | "pro" | "scale" | null) ?? "core");
    // Gate on the raw subscription status, not the display status above -- a
    // profile with no subscription at all also *displays* as "active" (free
    // access, nothing billed) and must not be counted as paying revenue.
    // Nor must a promo membership that has never been charged.
    const mrr = PAYING_STATUSES.has(profile?.subscription_status ?? "") && paid && price
      ? profile?.subscription_period === "yearly"
        ? Math.round(price.yearly / 12)
        : price.monthly
      : 0;

    // Most recent of "started a session" and "actually ran a tool" -- either
    // one is real evidence the account is in use, not just logged in once.
    const lastActiveAt = [u.last_sign_in_at, u.created_at, usageEntry?.lastEventAt]
      .filter((d): d is string => !!d)
      .reduce((latest, d) => (new Date(d).getTime() > new Date(latest).getTime() ? d : latest), new Date(0).toISOString());
    if (now - new Date(lastActiveAt).getTime() <= ACTIVE_NOW_WINDOW_MS) activeNowCount++;

    return {
      id: u.id,
      name: profile?.full_name || u.email?.split("@")[0] || "Unnamed",
      email: u.email ?? "",
      plan: displayPlan(profile, paid),
      status,
      mrr,
      signupDate: (u.created_at ?? new Date().toISOString()).slice(0, 10),
      lastActiveAt,
      country: "N/A",
      usage,
    };
  });

  return { users, nowIso: new Date().toISOString(), activeNowCount };
}

function mapJobStatus(status: string): SystemJobStatus {
  if (status === "failed") return "failed";
  if (status === "ready" || status === "sop_ready" || status === "complete" || status === "completed" || status === "done") {
    return "success";
  }
  if (status === "queued" || status === "opening_channel") return "queued";
  return "running";
}

/** A job still queued or running this long after it started has silently
 * died (a webhook never came, a worker crashed): the user is left looking at
 * a spinner, which is a failure even though nothing marked it as one. Long
 * clipping runs finish well inside this. */
const STUCK_AFTER_MS = 60 * 60 * 1000;

/** One row per tool table the queue reads. `error` lists the columns to try,
 * the raw provider detail first since the user-facing message is generic. */
const JOB_SOURCES: {
  table: string;
  type: SystemJobType;
  columns: string;
  error: string[];
  source?: string;
  /** Rows in this status aren't jobs anyone waited on (a superseded render). */
  hideStatus?: string;
  /** Sooner than STUCK_AFTER_MS for jobs that should be quick. */
  stuckAfterMs?: number;
}[] = [
  { table: "niche_bend_jobs", type: "niche-bend", columns: "source_url, error_message, updated_at", error: ["error_message"], source: "source_url" },
  { table: "transcripts", type: "transcript", columns: "source_url, error_message, updated_at", error: ["error_message"], source: "source_url" },
  { table: "downloads", type: "download", columns: "source_url, error_message, updated_at", error: ["error_message"], source: "source_url" },
  { table: "clip_projects", type: "clipping", columns: "source_url, error_message, updated_at", error: ["error_message"], source: "source_url" },
  // Server renders (worker/): the raw failure is in error_message, the code the app maps in error_code.
  { table: "clip_jobs", type: "clip-render", columns: "kind, clip_id, error_code, error_message, updated_at", error: ["error_message", "error_code"], source: "clip_id", hideStatus: "canceled", stuckAfterMs: 15 * 60 * 1000 },
  { table: "creator_analyses", type: "creator-analysis", columns: "source_url, error_message, updated_at", error: ["error_message"], source: "source_url" },
  { table: "niche_reports", type: "niche-report", columns: "platform, error_message, updated_at", error: ["error_message"] },
  { table: "video_generations", type: "video-generation", columns: "prompt, error_message, raw_error_message, updated_at", error: ["raw_error_message", "error_message"], source: "prompt" },
  { table: "image_generations", type: "image-generation", columns: "prompt, error_message, raw_error_message", error: ["raw_error_message", "error_message"], source: "prompt" },
  { table: "voiceover_generations", type: "voiceover-generation", columns: "title, error_message, raw_error_message, updated_at", error: ["raw_error_message", "error_message"], source: "title" },
];

/** The latest jobs from every tool, newest first. Each table is read with the
 * same `limit` so a quiet tool still shows up before the overall cut. */
export async function getSystemJobs(limit = 20): Promise<SystemJob[]> {
  const admin = createAdminClient();
  const results = await Promise.all(
    JOB_SOURCES.map((src) => {
      let query = admin.from(src.table).select(`id, status, user_id, created_at, ${src.columns}`);
      if (src.hideStatus) query = query.neq("status", src.hideStatus);
      return query
        .order("created_at", { ascending: false })
        .limit(limit)
        .then(({ data, error }) => {
          if (error) console.error(`[admin] job queue: ${src.table}`, error.message);
          return (data ?? []) as unknown as Record<string, string | null>[];
        });
    })
  );

  // Cut to the newest `limit` first, then label only those rows' owners.
  const newest = JOB_SOURCES.flatMap((src, i) => results[i].map((row) => ({ src, row })))
    .sort((a, b) => new Date(b.row.created_at as string).getTime() - new Date(a.row.created_at as string).getTime())
    .slice(0, limit);
  const emailById = await getEmailsById(newest.map(({ row }) => row.user_id as string));
  const now = Date.now();

  return newest.map(({ src, row }): SystemJob => {
    const createdAt = row.created_at as string;
    let status = mapJobStatus(row.status ?? "");
    const stuckAfter = src.stuckAfterMs ?? STUCK_AFTER_MS;
    if ((status === "running" || status === "queued") && now - new Date(createdAt).getTime() > stuckAfter) status = "stuck";
    const settled = status === "success" || status === "failed";
    const errorMessage = src.error.map((col) => row[col]).find((v) => v && v.trim()) ?? null;
    return {
      id: row.id as string,
      type: src.type,
      status,
      userEmail: emailById.get(row.user_id as string) ?? "N/A",
      startedAt: createdAt,
      durationMs: settled && row.updated_at ? new Date(row.updated_at).getTime() - new Date(createdAt).getTime() : undefined,
      errorMessage,
      source: src.source ? row[src.source] : null,
    };
  });
}

/** Stuck jobs count against the rate: the user never got a result. */
export function computeJobSuccessRate(jobs: SystemJob[]): number {
  const settled = jobs.filter((j) => j.status !== "running" && j.status !== "queued");
  if (settled.length === 0) return 100;
  return Number(((settled.filter((j) => j.status === "success").length / settled.length) * 100).toFixed(1));
}

// Backed by health_checks, written every 5 min by /api/cron/health-check
// (see supabase/migrations/20260731120000_endpoint_health_tracking.sql).
// null (not 0) means no checks have landed yet -- distinct from "0% uptime".
export async function getUptimeStats(): Promise<{ uptimePct: number | null; totalChecks: number }> {
  const since30 = new Date();
  since30.setUTCDate(since30.getUTCDate() - 29);
  const since = since30.toISOString();

  // Counted in the database: 30 days of 5-minute checks is ~8,600 rows, and
  // reading them used to stop at PostgREST's 1000-row cap.
  const [totalChecks, okCount] = await Promise.all([
    countRows("health_checks", (q) => q.gte("created_at", since)),
    countRows("health_checks", (q) => q.gte("created_at", since).eq("ok", true)),
  ]);
  if (totalChecks === 0) return { uptimePct: null, totalChecks: 0 };
  return { uptimePct: Number(((okCount / totalChecks) * 100).toFixed(2)), totalChecks };
}

// Backed by api_request_log, written by withApiLogging (src/lib/server/
// api-logging.ts) across the instrumented product/tool + MCP routes.
export async function getApiErrorRate(): Promise<{ errorRatePct: number | null; totalRequests: number }> {
  const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const [totalRequests, errorCount] = await Promise.all([
    countRows("api_request_log", (q) => q.gte("created_at", since24h)),
    countRows("api_request_log", (q) => q.gte("created_at", since24h).eq("is_error", true)),
  ]);
  if (totalRequests === 0) return { errorRatePct: null, totalRequests: 0 };
  return { errorRatePct: Number(((errorCount / totalRequests) * 100).toFixed(2)), totalRequests };
}

function percentile(sortedValues: number[], p: number): number {
  if (sortedValues.length === 0) return 0;
  const index = Math.min(sortedValues.length - 1, Math.floor(p * sortedValues.length));
  return sortedValues[index];
}

export async function getEndpointHealthToday(): Promise<ApiEndpointHealth[]> {
  const admin = createAdminClient();
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);

  const { data } = await selectAllRows((from, to, opts) =>
    admin
      .from("api_request_log")
      .select("endpoint, method, status, duration_ms", opts)
      .gte("created_at", startOfDay.toISOString())
      .order("id")
      .range(from, to),
  );

  const byEndpoint = new Map<string, { endpoint: string; method: string; durations: number[]; errors: number }>();

  for (const row of data ?? []) {
    const key = `${row.endpoint}::${row.method}`;
    const bucket =
      byEndpoint.get(key) ?? { endpoint: row.endpoint, method: row.method, durations: [] as number[], errors: 0 };
    bucket.durations.push(row.duration_ms);
    if (row.status >= 400) bucket.errors += 1;
    byEndpoint.set(key, bucket);
  }

  return [...byEndpoint.values()]
    .map((bucket) => {
      const sorted = [...bucket.durations].sort((a, b) => a - b);
      return {
        endpoint: bucket.endpoint,
        method: bucket.method,
        callsToday: bucket.durations.length,
        p50Ms: percentile(sorted, 0.5),
        p95Ms: percentile(sorted, 0.95),
        errorRatePct: Number(((bucket.errors / bucket.durations.length) * 100).toFixed(1)),
      };
    })
    .sort((a, b) => b.callsToday - a.callsToday);
}

// monthly_cost is an admin-entered budget figure, not pulled from any
// provider's billing API -- none of the integrated providers expose one
// here. `configured` just checks whether the referenced env var has a
// value set on this deployment, so a provider can be flagged as wired up
// or not without ever reading/exposing the secret itself.
export async function getApiProviders(): Promise<ApiProvider[]> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("api_providers")
    .select("id, name, category, env_var, website_url, notes, monthly_cost, currency, is_active, updated_at")
    .order("sort_order");

  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    category: row.category,
    envVar: row.env_var,
    websiteUrl: row.website_url,
    notes: row.notes,
    monthlyCost: row.monthly_cost,
    currency: row.currency,
    isActive: row.is_active,
    configured: row.env_var ? !!process.env[row.env_var] : false,
    updatedAt: row.updated_at,
  }));
}

export async function getFeatureFlags(): Promise<FeatureFlag[]> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("feature_flags")
    .select("id, label, description, enabled, rollout_pct")
    .order("id");

  return (data ?? []).map((row) => ({
    id: row.id,
    label: row.label,
    description: row.description,
    enabled: row.enabled,
    rolloutPct: row.rollout_pct,
  }));
}

const PROMO_CODE_SELECT = "id, code, reward_type, reward_value, max_uses, used_count, expires_at, is_active, created_at";

export function mapPromoCodeRow(row: {
  id: string;
  code: string;
  reward_type: string;
  reward_value: number;
  max_uses: number | null;
  used_count: number;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
}): PromoCode {
  return {
    id: row.id,
    code: row.code,
    rewardType: row.reward_type as PromoCode["rewardType"],
    rewardValue: row.reward_value,
    maxUses: row.max_uses,
    usedCount: row.used_count,
    expiresAt: row.expires_at,
    isActive: row.is_active,
    createdAt: row.created_at,
  };
}

export async function getPromoCodes(): Promise<PromoCode[]> {
  const admin = createAdminClient();
  const { data } = await admin.from("promo_codes").select(PROMO_CODE_SELECT).order("created_at", { ascending: false });

  return (data ?? []).map(mapPromoCodeRow);
}

export async function getAdminTeam(): Promise<AdminTeamMember[]> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("admin_team")
    .select("id, name, email, role, last_login_at")
    .order("created_at");

  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    lastLogin: row.last_login_at ?? new Date(0).toISOString(),
  }));
}

interface PlanDefinitionRow {
  id: string;
  name: string;
  info: string;
  price_monthly: number;
  price_yearly: number;
  recommended: boolean;
  monthly_only: boolean;
  cta: string;
  features: { text: string; tooltip?: string }[];
  limits: string | null;
  sort_order: number;
  credits_per_period: number | null;
}

function planRowToPricingPlan(row: PlanDefinitionRow): PricingPlan {
  return {
    id: row.id as PricingPlan["id"],
    name: row.name,
    info: row.info,
    price: { monthly: row.price_monthly, yearly: row.price_yearly },
    recommended: row.recommended || undefined,
    monthlyOnly: row.monthly_only || undefined,
    cta: row.cta,
    features: row.features,
    limits: row.limits ?? undefined,
    creditsPerPeriod: row.credits_per_period ?? undefined,
  };
}

/**
 * plan_definitions has no client RLS policy, so pass the service-role
 * client — a cookie-scoped client reads zero rows and silently gets the
 * PRICING_PLANS fallback.
 *
 * Falls back to the static PRICING_PLANS until the plan_definitions
 * migration is applied.
 */
const PLAN_DEFINITION_SELECT =
  "id, name, info, price_monthly, price_yearly, recommended, monthly_only, cta, features, limits, sort_order, credits_per_period";

export async function getPlanDefinitions(supabase: SupabaseClient): Promise<PricingPlan[]> {
  const { data } = await supabase.from("plan_definitions").select(PLAN_DEFINITION_SELECT).order("sort_order");
  const rows = (data as PlanDefinitionRow[]) ?? [];
  if (rows.length === 0) return PRICING_PLANS;
  return rows.map(planRowToPricingPlan);
}

export const PLAN_DEFINITIONS_CACHE_TAG = "plan-definitions";

/**
 * Cached read path for callers that don't need admin-fresh data, e.g. the
 * public pricing section, which every landing-page visitor triggers a fetch
 * from. Backed by Next's shared Data Cache (unstable_cache), so unlike a
 * plain in-process Map this stays consistent across serverless instances --
 * no split-brain where instance A shows a just-edited price and instance B
 * still has the old one. The 5-minute revalidate is a safety net; the write
 * path (PUT /api/admin/plan-definitions) calls revalidateTag on save so
 * admin edits show up immediately instead of waiting out the TTL. Falls
 * back to the source table on any cache-layer failure since unstable_cache
 * just re-invokes the function.
 */
export const getCachedPlanDefinitions = unstable_cache(
  async (): Promise<PricingPlan[]> => getPlanDefinitions(createAdminClient()),
  ["plan-definitions"],
  { tags: [PLAN_DEFINITIONS_CACHE_TAG], revalidate: 300 }
);

const ACTION_TONES: ToolTone[] = ["blue", "violet", "amber", "green", "rose", "sky"];

// action_key values are dotted/underscored pricing.ts config keys (e.g.
// "niche_bend.analyze_scrape", "image.nano_banana_pro") -- humanized
// generically rather than via a hand-maintained label map, so this never
// drifts out of sync with new keys added to pricing.ts.
function humanizeActionKey(key: string | null): string {
  if (!key) return "Other";
  return key
    .replace(/[._]/g, " ")
    .split(" ")
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(" ");
}

export async function getCreditsOverview(): Promise<CreditsOverview> {
  const admin = createAdminClient();
  const since30 = new Date();
  since30.setUTCDate(since30.getUTCDate() - 29);

  const [authUsers, profiles, { data: recentTxRows }, { data: ledger30Rows }, paidUserIds] = await Promise.all([
    listAllUsers(),
    getAllProfiles(),
    admin
      .from("credit_transactions")
      .select("id, user_id, amount, feature, action_key, granted_by, created_at")
      .order("created_at", { ascending: false })
      .limit(200),
    // Paged: a busy month passes PostgREST's 1000-row cap.
    selectAllRows((from, to, opts) =>
      admin
        .from("credit_transactions")
        .select("user_id, amount, action_key, created_at", opts)
        .gte("created_at", since30.toISOString())
        .order("id")
        .range(from, to),
    ),
    getPaidUserIds(),
  ]);

  const emailById = new Map(authUsers.map((u) => [u.id, u.email ?? "N/A"]));
  const profileById = new Map(
    (profiles ?? []).map((p) => [
      p.id,
      p as { full_name: string | null; plan: string | null; subscription_status: string | null; credits: number },
    ])
  );
  const nameFor = (userId: string) =>
    profileById.get(userId)?.full_name || emailById.get(userId)?.split("@")[0] || "Unknown";

  const totalOutstanding = (profiles ?? []).reduce((sum, p) => sum + (p.credits ?? 0), 0);

  const days = last30Days();
  const byDay = new Map(days.map((d) => [d, { spent: 0, granted: 0 }]));
  const spendByActionMap = new Map<string, number>();
  const spendByUserMap = new Map<string, number>();

  const todayStr = days[days.length - 1];
  const since7Str = days[days.length - 7];

  let spentToday = 0;
  let spentLast7Days = 0;
  let spentLast30Days = 0;

  for (const row of ledger30Rows ?? []) {
    const day = (row.created_at as string).slice(0, 10);
    const amount = row.amount as number;
    const bucket = byDay.get(day);

    if (amount < 0) {
      const spent = -amount;
      if (bucket) bucket.spent += spent;
      spentLast30Days += spent;
      if (day === todayStr) spentToday += spent;
      if (day >= since7Str) spentLast7Days += spent;
      const key = (row.action_key as string | null) ?? "other";
      spendByActionMap.set(key, (spendByActionMap.get(key) ?? 0) + spent);
      spendByUserMap.set(row.user_id, (spendByUserMap.get(row.user_id) ?? 0) + spent);
    } else if (bucket) {
      bucket.granted += amount;
    }
  }

  const dailySeries = days.map((date) => ({ date, ...byDay.get(date)! }));

  const spendByAction = [...spendByActionMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([actionKey, amount], i) => ({
      actionKey,
      label: humanizeActionKey(actionKey === "other" ? null : actionKey),
      amount,
      tone: ACTION_TONES[i % ACTION_TONES.length],
    }));

  const topSpenders = [...spendByUserMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([userId, spent30d]) => {
      const profile = profileById.get(userId);
      return {
        id: userId,
        name: nameFor(userId),
        email: emailById.get(userId) ?? "N/A",
        plan: displayPlan(profile, paidUserIds.has(userId)),
        spent30d,
        balance: profile?.credits ?? 0,
      };
    });

  const recentTransactions = (recentTxRows ?? []).map((row) => ({
    id: row.id,
    userId: row.user_id,
    userName: nameFor(row.user_id),
    userEmail: emailById.get(row.user_id) ?? "N/A",
    amount: row.amount,
    feature: row.feature,
    actionKey: row.action_key,
    grantedBy: row.granted_by,
    createdAt: row.created_at,
  }));

  return {
    totalOutstanding,
    spentToday,
    spentLast7Days,
    spentLast30Days,
    dailySeries,
    spendByAction,
    topSpenders,
    recentTransactions,
  };
}

export async function getUsersForCreditsAdmin(): Promise<CreditsAdminUser[]> {
  // Same reads as getCreditsOverview -- cache() makes the page pay once.
  const [authUsers, profiles, paidUserIds] = await Promise.all([listAllUsers(), getAllProfiles(), getPaidUserIds()]);

  const profileById = new Map(
    (profiles ?? []).map((p) => [
      p.id,
      p as { full_name: string | null; plan: string | null; subscription_status: string | null; credits: number },
    ])
  );

  return authUsers.map((u) => {
    const profile = profileById.get(u.id);
    return {
      id: u.id,
      name: profile?.full_name || u.email?.split("@")[0] || "Unnamed",
      email: u.email ?? "",
      plan: displayPlan(profile, paidUserIds.has(u.id)),
      credits: profile?.credits ?? 0,
    };
  });
}

/** One row of billing_transactions, the ledger the billing webhook writes. */
interface LedgerRow {
  id: string;
  kind: "payment" | "refund" | "failed";
  object_id: string;
  user_id: string | null;
  subscription_id: string | null;
  plan: string | null;
  period: string | null;
  pack: string | null;
  item_label: string | null;
  reason: string;
  amount: number | string;
  net: number | string | null;
  currency: string;
  failure_reason: string | null;
  attempts: number | null;
  occurred_at: string;
}

const LEDGER_SELECT =
  "id, kind, object_id, user_id, subscription_id, plan, period, pack, item_label, reason, amount, net, currency, failure_reason, attempts, occurred_at";

const BILLING_REASON_LABEL: Record<string, string> = {
  new_subscription: "New subscription",
  renewal: "Renewal",
  credit_pack: "Credit top-up",
  other: "Other",
};

/** "Pro, monthly" or "3,000 credits", from our own catalog columns. */
function ledgerItemLabel(row: Pick<LedgerRow, "plan" | "period" | "pack" | "item_label">): string | null {
  if (row.plan) return `${PLAN_LABEL[row.plan] ?? row.plan}${row.period ? `, ${row.period}` : ""}`;
  if (row.pack) return `${Number(row.pack).toLocaleString("en-US")} credits`;
  return row.item_label;
}

/** Name and email for each user behind a set of ledger rows. */
async function getLedgerPeople(rows: { user_id: string | null }[]): Promise<(userId: string | null) => { name: string; email: string }> {
  const ids = [...new Set(rows.map((r) => r.user_id).filter((id): id is string => !!id))];
  const [emails, { data: profiles }] = ids.length
    ? await Promise.all([getEmailsById(ids), createAdminClient().from("profiles").select("id, full_name").in("id", ids)])
    : [new Map<string, string>(), { data: [] as { id: string; full_name: string | null }[] }];
  const nameById = new Map((profiles ?? []).map((p) => [p.id as string, (p.full_name as string | null)?.trim() || null]));
  return (userId) => {
    const email = (userId && emails.get(userId)) || "N/A";
    const name = (userId && nameById.get(userId)) || (email !== "N/A" ? email : "Unknown");
    return { name, email };
  };
}

function toRevenueTransaction(row: LedgerRow, person: { name: string; email: string }): RevenueTransaction {
  return {
    id: row.object_id,
    type: row.kind === "refund" ? "order.refunded" : "order.paid",
    userName: person.name,
    userEmail: person.email,
    itemLabel: ledgerItemLabel(row) ?? (row.kind === "refund" ? "Refund" : "Payment"),
    billingReason: BILLING_REASON_LABEL[row.reason] ?? null,
    amount: Number(row.amount),
    net: row.net === null ? undefined : Number(row.net),
    currency: row.currency,
    createdAt: row.occurred_at,
  };
}

/**
 * Subscribers, MRR and the per-plan split, from our own profiles. Only the
 * handful of profiles that ever subscribed are read: an account without a
 * subscription status can't be paying. Shared by the overview (which needs
 * just these figures) and the revenue page.
 */
const getSubscriptionSummary = cache(async () => {
  const [subscribers, planDefs, paidUserIds] = await Promise.all([
    getSubscriberProfiles(),
    getAdminPlanDefinitions(),
    getPaidUserIds(),
  ]);
  const priceByPlan = new Map(planDefs.map((p) => [p.id, p.price]));

  let mrr = 0;
  let activeSubscribers = 0;
  let trialingCount = 0;
  let pastDueCount = 0;
  const planBuckets: Record<string, { count: number; mrr: number }> = {
    core: { count: 0, mrr: 0 },
    pro: { count: 0, mrr: 0 },
    scale: { count: 0, mrr: 0 },
  };

  for (const row of subscribers) {
    // Accounts that never paid (promo memberships, the owner's own test
    // trial) aren't subscribers in any of these figures.
    if (!paidUserIds.has(row.id)) continue;
    const status = row.subscription_status;
    if (status === "trialing") {
      trialingCount++;
      continue;
    }
    if (!PAYING_STATUSES.has(status ?? "")) continue;

    activeSubscribers++;
    if (status === "past_due") pastDueCount++;

    const plan = row.plan ?? "core";
    const price = priceByPlan.get(plan as PricingPlan["id"]);
    const monthly = price ? (row.subscription_period === "yearly" ? price.yearly / 12 : price.monthly) : 0;
    mrr += monthly;
    const bucket = planBuckets[plan] ?? (planBuckets[plan] = { count: 0, mrr: 0 });
    bucket.count++;
    bucket.mrr += monthly;
  }

  return { mrr, activeSubscribers, trialingCount, pastDueCount, planBuckets, paidUserIds };
});

const FAILED_PAYMENT_KIND: Record<string, FailedPaymentKind> = {
  renewal: "renewal",
  new_subscription: "new_signup",
  credit_pack: "credit_pack",
};

/**
 * Failed charges from the last 90 days, one row per charge (the webhook
 * updates it with each new attempt). A failure counts as recovered once a
 * payment on the same subscription, or by the same user, lands after it --
 * a declined checkout retried successfully often lands on a fresh
 * subscription.
 */
export async function getFailedPayments(): Promise<FailedPayment[]> {
  const admin = createAdminClient();
  const since = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();

  const [{ data: failedRows, error }, { data: successRows }] = await Promise.all([
    admin
      .from("billing_transactions")
      .select(LEDGER_SELECT)
      .eq("kind", "failed")
      .gte("occurred_at", since)
      .order("occurred_at", { ascending: false })
      .limit(500),
    admin
      .from("billing_transactions")
      .select("subscription_id, user_id, occurred_at")
      .eq("kind", "payment")
      .gte("occurred_at", since)
      .limit(5000),
  ]);
  if (error) throw error;

  const failures = (failedRows ?? []) as LedgerRow[];
  if (failures.length === 0) return [];

  // Latest successful payment per subscription and per user, keyed "s:<id>" / "u:<id>".
  const lastSuccess = new Map<string, number>();
  const noteSuccess = (key: string, at: number) => {
    if (at > (lastSuccess.get(key) ?? 0)) lastSuccess.set(key, at);
  };
  for (const row of (successRows ?? []) as { subscription_id: string | null; user_id: string | null; occurred_at: string }[]) {
    const at = Date.parse(row.occurred_at);
    if (row.subscription_id) noteSuccess(`s:${row.subscription_id}`, at);
    if (row.user_id) noteSuccess(`u:${row.user_id}`, at);
  }

  const personOf = await getLedgerPeople(failures);

  return failures.map((row) => {
    const { name, email } = personOf(row.user_id);
    const failedAt = Date.parse(row.occurred_at);
    const paidAfter = (key: string | null) => !!key && (lastSuccess.get(key) ?? 0) > failedAt;
    return {
      paymentId: row.object_id,
      userId: row.user_id,
      userName: name,
      userEmail: email,
      kind: FAILED_PAYMENT_KIND[row.reason] ?? "other",
      planLabel: ledgerItemLabel(row),
      amount: Number(row.amount),
      reason: row.failure_reason,
      attempts: Math.max(row.attempts ?? 1, 1),
      failedAt: row.occurred_at,
      recovered:
        paidAfter(row.subscription_id ? `s:${row.subscription_id}` : null) || paidAfter(row.user_id ? `u:${row.user_id}` : null),
    };
  });
}

export async function getRevenueData(): Promise<RevenueData> {
  const admin = createAdminClient();
  const since30 = new Date();
  since30.setUTCDate(since30.getUTCDate() - 29);
  since30.setUTCHours(0, 0, 0, 0);
  const since30Iso = since30.toISOString();
  const days = last30Days();

  const [summary, { data: cancellationRows }, { data: windowRows }, { data: latestRows }, { data: churnedRows }, failedPayments] =
    await Promise.all([
      getSubscriptionSummary(),
      admin
        .from("cancellation_feedback")
        .select("reason, outcome")
        .order("created_at", { ascending: false })
        .limit(500),
      selectAllRows<LedgerRow>((from, to, opts) =>
        admin
          .from("billing_transactions")
          .select(LEDGER_SELECT, opts)
          .in("kind", ["payment", "refund"])
          .gte("occurred_at", since30Iso)
          .order("id")
          .range(from, to),
      ),
      admin
        .from("billing_transactions")
        .select(LEDGER_SELECT)
        .in("kind", ["payment", "refund"])
        .order("occurred_at", { ascending: false })
        .limit(100),
      // Access ended in the window: applySubscription sets the period end to
      // when a canceled subscription stopped.
      admin
        .from("profiles")
        .select("id")
        .eq("subscription_status", "canceled")
        .gte("subscription_current_period_end", since30Iso)
        .limit(5000),
      getFailedPayments().catch((error) => {
        console.error("[admin/revenue] Failed payments unavailable:", error);
        return [] as FailedPayment[];
      }),
    ]);
  const { mrr, activeSubscribers, trialingCount, pastDueCount, planBuckets, paidUserIds } = summary;

  const churnedLast30d = (churnedRows ?? []).filter((row) => paidUserIds.has(row.id as string)).length;
  const newSubscribersLast30d = new Set(
    windowRows
      .filter((row) => row.kind === "payment" && row.reason === "new_subscription" && Number(row.amount) > 0 && row.user_id)
      .map((row) => row.user_id),
  ).size;

  // Net of the provider's fees and tax where it reports them; refunds are
  // stored as negative amounts.
  const byDay = new Map(days.map((d) => [d, 0]));
  for (const row of windowRows) {
    const day = new Date(row.occurred_at).toISOString().slice(0, 10);
    if (!byDay.has(day)) continue;
    const value = row.kind === "payment" && row.net !== null ? Number(row.net) : Number(row.amount);
    byDay.set(day, (byDay.get(day) ?? 0) + value);
  }
  const dailySeries = days.map((date) => ({ date, collected: Math.round((byDay.get(date) ?? 0) * 100) / 100 }));
  const netCollectedLast30d = dailySeries.reduce((sum, point) => sum + point.collected, 0);

  const latest = (latestRows ?? []) as LedgerRow[];
  const personOf = await getLedgerPeople(latest);
  const recentTransactions = latest.map((row) => toRevenueTransaction(row, personOf(row.user_id)));

  const reasonCounts: Record<string, number> = {};
  for (const row of cancellationRows ?? []) {
    if (row.outcome !== "canceled") continue;
    reasonCounts[row.reason] = (reasonCounts[row.reason] ?? 0) + 1;
  }
  const cancellationBreakdown = CANCELLATION_REASONS.map((r) => ({
    reason: r.id,
    label: r.label,
    count: reasonCounts[r.id] ?? 0,
    tone: CANCELLATION_REASON_TONE[r.id],
  })).filter((entry) => entry.count > 0);

  return {
    mrr: Math.round(mrr),
    arr: Math.round(mrr * 12),
    arpu: activeSubscribers ? Math.round((mrr / activeSubscribers) * 100) / 100 : 0,
    activeSubscribers,
    trialingCount,
    pastDueCount,
    churnedLast30d,
    newSubscribersLast30d,
    churnRatePct: Number(((churnedLast30d / (activeSubscribers + churnedLast30d || 1)) * 100).toFixed(1)),
    netCollectedLast30d: Math.round(netCollectedLast30d * 100) / 100,
    planBreakdown: (["core", "pro", "scale"] as const).map((plan) => ({
      plan,
      label: PLAN_LABEL[plan],
      subscriberCount: planBuckets[plan].count,
      mrr: Math.round(planBuckets[plan].mrr),
      tone: PLAN_TONE[plan],
    })),
    dailySeries,
    recentTransactions,
    failedPayments,
    webhookConfigured: !!process.env.PADDLE_WEBHOOK_SECRET,
    cancellationBreakdown,
  };
}

/** Credits held across every balance. Nearly every account sits at zero, so
 * only the non-zero balances are read. */
async function getCreditsOutstanding(): Promise<number> {
  const admin = createAdminClient();
  const { data } = await selectAllRows<{ credits: number }>((from, to, opts) =>
    admin.from("profiles").select("id, credits", opts).neq("credits", 0).order("id").range(from, to),
  );
  return data.reduce((sum, row) => sum + (row.credits ?? 0), 0);
}

/** Credits charged since UTC midnight. */
async function getCreditsSpentToday(): Promise<number> {
  const admin = createAdminClient();
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);
  const { data } = await selectAllRows<{ amount: number }>((from, to, opts) =>
    admin
      .from("credit_transactions")
      .select("id, amount", opts)
      .lt("amount", 0)
      .gte("created_at", startOfDay.toISOString())
      .order("id")
      .range(from, to),
  );
  return data.reduce((sum, row) => sum - row.amount, 0);
}

/**
 * Exactly what the overview shows, each figure from its cheapest source:
 * counts instead of row reads, the few subscriber profiles instead of every
 * profile, and no billing API call (MRR and subscriber counts come from our own
 * tables, as they always did). It used to assemble the users, credits and
 * revenue pages' full datasets just to read a handful of numbers off them.
 */
export async function getOverviewData() {
  const [
    totalUsers,
    signupSeries,
    usage,
    planDistribution,
    activityLog,
    systemJobs,
    subscriptions,
    creditsOutstanding,
    creditsSpentToday,
    activePromoCodes,
    enabledFeatureFlags,
  ] = await Promise.all([
    countAuthUsers(),
    getSignupSeries(),
    getUsageData(),
    getPlanDistribution(),
    getActivitySources(),
    getSystemJobs(20),
    getSubscriptionSummary(),
    getCreditsOutstanding(),
    getCreditsSpentToday(),
    countRows("promo_codes", (q) => q.eq("is_active", true)),
    countRows("feature_flags", (q) => q.eq("enabled", true)),
  ]);

  return {
    totalUsers,
    payingUsers: subscriptions.activeSubscribers,
    activeTrials: subscriptions.trialingCount,
    currentMrr: Math.round(subscriptions.mrr),
    signupSeries,
    usageSeries: usage.series,
    toolUsageShare: usage.share,
    planDistribution,
    activityLog: mergeActivity(activityLog, systemJobs),
    systemJobs,
    jobSuccessRatePct: computeJobSuccessRate(systemJobs),
    creditsOutstanding,
    creditsSpentToday,
    activePromoCodes,
    enabledFeatureFlags,
  };
}

// ---------------------------------------------------------------------------
// The sidebar status card (src/lib/server/admin-pulse.ts). It refreshes every
// few minutes while an admin tab is open, so these read counts and a handful
// of columns -- never the rows a page would.
// ---------------------------------------------------------------------------

const DAY_MS = 24 * 60 * 60 * 1000;

export interface JobHealth {
  /** Jobs that reached an end state (stuck counts as one: the user got nothing). */
  settled: number;
  failed: number;
  stuck: number;
  /** The tool with the most failed + stuck jobs, if any. */
  worstType: SystemJobType | null;
}

export interface RenderHealth {
  /** The render worker's last check-in (null: never seen). */
  workerLastSeen: string | null;
  done: number;
  failed: number;
  /** 95th percentile of a finished render's total time, queue excluded (ms). */
  p95Ms: number | null;
  queued: number;
  /** How long the oldest waiting render has waited (ms). */
  oldestQueuedMs: number | null;
}

/** The server renders (clip_jobs, worker/) over the last 24 hours, and the queue now. */
export async function getRenderHealth(): Promise<RenderHealth> {
  const admin = createAdminClient();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const [worker, finished, waiting] = await Promise.all([
    admin.from("clip_workers").select("last_seen").order("last_seen", { ascending: false }).limit(1).maybeSingle<{ last_seen: string }>(),
    admin
      .from("clip_jobs")
      .select("status, timings")
      .eq("kind", "render")
      .in("status", ["done", "failed"])
      .gte("created_at", since)
      .limit(5000)
      .returns<{ status: string; timings: { totalMs?: number } | null }[]>(),
    admin
      .from("clip_jobs")
      .select("created_at")
      .eq("kind", "render")
      .eq("status", "queued")
      .order("created_at", { ascending: true })
      .limit(1000)
      .returns<{ created_at: string }[]>(),
  ]);
  if (finished.error) throw finished.error;
  const rows = finished.data ?? [];
  const totals = rows
    .map((row) => Number(row.timings?.totalMs))
    .filter((ms) => Number.isFinite(ms) && ms > 0)
    .sort((a, b) => a - b);
  const queued = waiting.data ?? [];
  return {
    workerLastSeen: worker.data?.last_seen ?? null,
    done: rows.filter((row) => row.status === "done").length,
    failed: rows.filter((row) => row.status === "failed").length,
    p95Ms: totals.length ? totals[Math.min(totals.length - 1, Math.floor(totals.length * 0.95))] : null,
    queued: queued.length,
    oldestQueuedMs: queued.length ? Date.now() - Date.parse(queued[0].created_at) : null,
  };
}

/** Every tool's jobs from the last 24 hours. Older stuck rows are left out:
 * one stuck since last week has already been seen on the System page. */
export async function getJobHealth24h(): Promise<JobHealth> {
  const admin = createAdminClient();
  const since = new Date(Date.now() - DAY_MS).toISOString();
  const results = await Promise.all(
    JOB_SOURCES.map((src) =>
      admin
        .from(src.table)
        .select("status, created_at")
        .gte("created_at", since)
        .limit(1000)
        .then(({ data, error }) => {
          if (error) console.error(`[admin] pulse: ${src.table}`, error.message);
          return (data ?? []) as { status: string | null; created_at: string }[];
        })
    )
  );

  const now = Date.now();
  let settled = 0;
  let failed = 0;
  let stuck = 0;
  const problems = new Map<SystemJobType, number>();
  JOB_SOURCES.forEach((src, i) => {
    for (const row of results[i]) {
      const status = mapJobStatus(row.status ?? "");
      if (status === "success") {
        settled++;
        continue;
      }
      const isStuck = status !== "failed" && now - new Date(row.created_at).getTime() > STUCK_AFTER_MS;
      if (status !== "failed" && !isStuck) continue; // still in flight
      settled++;
      if (isStuck) stuck++;
      else failed++;
      problems.set(src.type, (problems.get(src.type) ?? 0) + 1);
    }
  });

  const worstType = [...problems.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  return { settled, failed, stuck, worstType };
}

/** [last 7 days, the 7 before] for signups, tool runs and first payments. */
export async function getWeekOverWeekCounts(): Promise<{
  signups: [number, number];
  runs: [number, number];
  newPaying: [number, number];
}> {
  const now = Date.now();
  const weekAgo = new Date(now - 7 * DAY_MS).toISOString();
  const twoWeeksAgo = new Date(now - 14 * DAY_MS).toISOString();

  const [signupsNow, signupsBefore, runsNow, runsBefore, { data: paidRows }] = await Promise.all([
    countRows("profiles", (q) => q.gte("created_at", weekAgo)),
    countRows("profiles", (q) => q.gte("created_at", twoWeeksAgo).lt("created_at", weekAgo)),
    countRows("usage_events", (q) => q.gte("created_at", weekAgo)),
    countRows("usage_events", (q) => q.gte("created_at", twoWeeksAgo).lt("created_at", weekAgo)),
    // A subscription's first charge.
    createAdminClient()
      .from("billing_transactions")
      .select("object_id, occurred_at")
      .eq("kind", "payment")
      .eq("reason", "new_subscription")
      .gt("amount", 0)
      .gte("occurred_at", twoWeeksAgo)
      .limit(1000),
  ]);

  const weekAgoMs = Date.parse(weekAgo);
  const paidNow = new Set<string>();
  const paidBefore = new Set<string>();
  for (const row of (paidRows ?? []) as { object_id: string; occurred_at: string }[]) {
    (Date.parse(row.occurred_at) >= weekAgoMs ? paidNow : paidBefore).add(row.object_id);
  }

  return {
    signups: [signupsNow, signupsBefore],
    runs: [runsNow, runsBefore],
    newPaying: [paidNow.size, paidBefore.size],
  };
}

/** The newest uptime probe (/api/cron/health-check, every 5 minutes). */
export async function getLatestHealthCheck(): Promise<{ ok: boolean; createdAt: string } | null> {
  const { data } = await createAdminClient()
    .from("health_checks")
    .select("ok, created_at")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data ? { ok: data.ok, createdAt: data.created_at } : null;
}

// ---------------------------------------------------------------------------
// The overview's activity feed. activity_log alone only ever holds affiliate
// waitlist joins, so the feed is assembled from what actually happens: new
// accounts, payments, jobs that failed, plus whatever activity_log has. A few
// of each, so no single kind (7K signups in a day) crowds out the rest.
// ---------------------------------------------------------------------------

const FEED_PER_SOURCE = 3;

/** Signups, payments and activity_log rows. Failed jobs are folded in by
 * mergeActivity from the job list the overview already reads. */
async function getActivitySources(): Promise<ActivityLogEntry[]> {
  const admin = createAdminClient();
  const [logged, { data: profiles }, { data: payments }] = await Promise.all([
    getActivityLog(FEED_PER_SOURCE),
    admin.from("profiles").select("id, full_name, created_at").order("created_at", { ascending: false }).limit(FEED_PER_SOURCE),
    admin
      .from("billing_transactions")
      .select(LEDGER_SELECT)
      .in("kind", ["payment", "failed"])
      .order("occurred_at", { ascending: false })
      .limit(FEED_PER_SOURCE),
  ]);

  const emails = await getEmailsById((profiles ?? []).map((p) => p.id as string));
  const signups = (profiles ?? []).map((p): ActivityLogEntry => {
    const email = emails.get(p.id as string) ?? "N/A";
    return {
      id: `signup-${p.id}`,
      type: "user",
      message: `${(p.full_name as string | null)?.trim() || email} signed up`,
      actor: email,
      timestamp: p.created_at as string,
    };
  });

  const ledger = (payments ?? []) as LedgerRow[];
  const personOf = await getLedgerPeople(ledger);
  const billing = ledger.map((row): ActivityLogEntry => {
    const person = personOf(row.user_id);
    const amountValue = Math.abs(Number(row.amount));
    const amount = amountValue > 0 ? formatCurrency(amountValue) : null;
    const paid = row.kind === "payment";
    return {
      id: `payment-${row.id}`,
      type: "billing",
      message: paid
        ? `${person.name} paid${amount ? ` ${amount}` : ""}`
        : `${person.name}'s payment was declined${amount ? ` (${amount})` : ""}`,
      actor: ledgerItemLabel(row) ?? person.email,
      timestamp: row.occurred_at,
    };
  });

  return [...logged, ...signups, ...billing];
}

/** The sources plus the latest failed or stuck jobs, newest first. */
function mergeActivity(sources: ActivityLogEntry[], jobs: SystemJob[], limit = 7): ActivityLogEntry[] {
  const broken = jobs
    .filter((j) => j.status === "failed" || j.status === "stuck")
    .slice(0, FEED_PER_SOURCE)
    .map(
      (j): ActivityLogEntry => ({
        id: `job-${j.id}`,
        type: "system",
        message: `${JOB_TYPE_LABEL[j.type]} ${j.status === "stuck" ? "stuck" : "failed"}`,
        actor: j.userEmail,
        timestamp: j.startedAt,
      })
    );
  return [...sources, ...broken]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, limit);
}
