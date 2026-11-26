// Paddle Billing adapter: price ids, the REST calls we need (cancel, customer
// portal), webhook signature verification, and turning Paddle's webhook
// payloads into the provider-neutral records in ./provider.ts.
//
// Env is read lazily (inside functions) so importing this never throws
// during `next build`. Until the Paddle env vars are set, checkout reports
// itself unavailable and the webhook rejects every delivery.
//
// Payload shapes follow developer.paddle.com (Billing API v1, checked
// 2026-11-26). Amounts arrive as integer strings in the currency's lowest
// unit ("3900" = $39.00).
import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import {
  CREDIT_PACK_IDS,
  SUBSCRIPTION_PLAN_IDS,
  type BillingPeriod,
  type CatalogItem,
} from "@/lib/billing/catalog";
import type { PaddleCheckoutDescriptor } from "@/lib/billing/types";
import type {
  BillingProvider,
  BillingReason,
  FailedPaymentRecord,
  PaymentRecord,
  RefundRecord,
  SubscriptionSnapshot,
  SubscriptionStatus,
} from "@/lib/server/billing/provider";

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

export function paddleEnvironment(): "sandbox" | "production" {
  return process.env.NEXT_PUBLIC_PADDLE_ENV === "sandbox" ? "sandbox" : "production";
}

function apiBase(): string {
  return paddleEnvironment() === "sandbox" ? "https://sandbox-api.paddle.com" : "https://api.paddle.com";
}

/** The env var holding the Paddle price id for one catalog item. */
function priceEnvName(item: CatalogItem): string {
  return item.kind === "subscription"
    ? `PADDLE_PRICE_${item.planId.toUpperCase()}_${item.period.toUpperCase()}`
    : `PADDLE_PRICE_CREDITS_${item.packId}`;
}

function allCatalogItems(): CatalogItem[] {
  const items: CatalogItem[] = [];
  for (const planId of SUBSCRIPTION_PLAN_IDS) {
    for (const period of ["monthly", "yearly"] as BillingPeriod[]) items.push({ kind: "subscription", planId, period });
  }
  for (const packId of CREDIT_PACK_IDS) items.push({ kind: "credits", packId });
  return items;
}

export function priceIdFor(item: CatalogItem): string | null {
  return process.env[priceEnvName(item)]?.trim() || null;
}

/** Reverse lookup for webhooks: Paddle price id -> what we sold. */
export function itemForPriceId(priceId: string): CatalogItem | null {
  for (const item of allCatalogItems()) {
    if (priceIdFor(item) === priceId) return item;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Webhook signatures
// ---------------------------------------------------------------------------

/**
 * Paddle's guide suggests a 5-second window. A little more room absorbs clock
 * skew; replays inside it are harmless because every event is deduped on its
 * event_id before anything is processed.
 */
const SIGNATURE_TOLERANCE_SEC = 300;

/**
 * Verifies a `Paddle-Signature: ts=<unix>;h1=<hex>` header: HMAC-SHA256 of
 * `${ts}:${rawBody}`, keyed with the notification destination's secret.
 * There can be several h1 values while a secret is being rotated; any match
 * passes.
 */
export function verifyPaddleSignature(rawBody: string, header: string | null, secret: string, nowMs = Date.now()): boolean {
  if (!header) return false;
  let ts: string | null = null;
  const signatures: string[] = [];
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim();
    const value = part.slice(eq + 1).trim();
    if (key === "ts") ts = value;
    else if (key === "h1") signatures.push(value);
  }
  if (!ts || !/^\d+$/.test(ts) || signatures.length === 0) return false;
  if (Math.abs(nowMs / 1000 - Number(ts)) > SIGNATURE_TOLERANCE_SEC) return false;

  const expected = Buffer.from(createHmac("sha256", secret).update(`${ts}:${rawBody}`).digest("hex"), "utf8");
  return signatures.some((signature) => {
    const given = Buffer.from(signature, "utf8");
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}

// ---------------------------------------------------------------------------
// Payload shapes (only the fields we read)
// ---------------------------------------------------------------------------

export interface PaddleEvent {
  event_id: string;
  event_type: string;
  occurred_at: string;
  notification_id?: string;
  data: unknown;
}

type CustomData = Record<string, unknown> | null | undefined;

interface PaddleItem {
  price?: { id?: string | null } | null;
  price_id?: string | null;
  quantity?: number | null;
}

export interface PaddleSubscription {
  id: string;
  status: string;
  customer_id?: string | null;
  custom_data?: CustomData;
  items?: PaddleItem[] | null;
  current_billing_period?: { starts_at: string; ends_at: string } | null;
  scheduled_change?: { action: string; effective_at: string } | null;
  canceled_at?: string | null;
  updated_at?: string | null;
}

interface PaddleTotals {
  total?: string | null;
  fee?: string | null;
  earnings?: string | null;
  currency_code?: string | null;
}

export interface PaddleTransaction {
  id: string;
  status?: string;
  origin?: string | null;
  customer_id?: string | null;
  subscription_id?: string | null;
  custom_data?: CustomData;
  items?: PaddleItem[] | null;
  currency_code?: string | null;
  details?: { totals?: PaddleTotals | null } | null;
  payments?: { status?: string | null; error_code?: string | null; created_at?: string | null }[] | null;
  billed_at?: string | null;
  updated_at?: string | null;
  created_at?: string | null;
}

export interface PaddleAdjustment {
  id: string;
  action: string;
  status: string;
  transaction_id: string;
  subscription_id?: string | null;
  customer_id?: string | null;
  totals?: PaddleTotals | null;
  currency_code?: string | null;
  updated_at?: string | null;
  created_at?: string | null;
}

// ---------------------------------------------------------------------------
// Normalizing
// ---------------------------------------------------------------------------

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function userIdFrom(customData: CustomData): string | null {
  const id = customData?.user_id;
  return typeof id === "string" && UUID_RE.test(id) ? id : null;
}

function priceIdOf(item: PaddleItem): string | null {
  return item.price?.id ?? item.price_id ?? null;
}

/** "3900" (lowest unit) -> 39. */
function money(value: string | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n / 100 : null;
}

export function normalizeSubscription(sub: PaddleSubscription, occurredAt: string): SubscriptionSnapshot {
  const priceId = (sub.items ?? []).map(priceIdOf).find(Boolean) ?? null;
  const item = priceId ? itemForPriceId(priceId) : null;

  // A scheduled cancel leaves Paddle's status as it was (active, trialing or
  // past_due) until the period ends; we call that "canceling".
  const cancelScheduled = sub.scheduled_change?.action === "cancel";
  let status: SubscriptionStatus;
  switch (sub.status) {
    case "active":
    case "trialing":
    case "past_due":
      status = cancelScheduled ? "canceling" : sub.status;
      break;
    case "paused":
    case "canceled":
      status = sub.status;
      break;
    default:
      // Unknown status: treat as no access rather than guessing at access.
      status = "paused";
  }

  // A canceled subscription has no current period; access ended when it was canceled.
  const currentPeriodEnd =
    sub.status === "canceled"
      ? (sub.canceled_at ?? occurredAt)
      : (sub.current_billing_period?.ends_at ?? sub.scheduled_change?.effective_at ?? null);

  return {
    provider: "paddle",
    subscriptionId: sub.id,
    customerId: sub.customer_id ?? null,
    userId: userIdFrom(sub.custom_data),
    status,
    plan: item?.kind === "subscription" ? { planId: item.planId, period: item.period } : null,
    currentPeriodEnd,
    updatedAt: sub.updated_at ?? occurredAt,
  };
}

function resolveItems(txn: PaddleTransaction) {
  const items: { item: CatalogItem; quantity: number }[] = [];
  const unknownPriceIds: string[] = [];
  for (const line of txn.items ?? []) {
    const priceId = priceIdOf(line);
    if (!priceId) continue;
    const item = itemForPriceId(priceId);
    if (item) items.push({ item, quantity: Math.max(1, line.quantity ?? 1) });
    else unknownPriceIds.push(priceId);
  }
  return { items, unknownPriceIds };
}

function reasonFor(txn: PaddleTransaction, items: { item: CatalogItem }[]): BillingReason {
  const isPack = items.length > 0 && items.every(({ item }) => item.kind === "credits");
  if (isPack) return "credit_pack";
  if (!txn.subscription_id) return "other";
  if (txn.origin === "subscription_recurring") return "renewal";
  if (txn.origin === "web" || txn.origin === "api") return "new_subscription";
  return "other";
}

function moneyFields(txn: { details?: { totals?: PaddleTotals | null } | null; totals?: PaddleTotals | null; currency_code?: string | null }) {
  const totals = txn.details?.totals ?? txn.totals ?? null;
  return {
    amount: money(totals?.total) ?? 0,
    net: money(totals?.earnings),
    fee: money(totals?.fee),
    currency: (totals?.currency_code ?? txn.currency_code ?? "USD").toUpperCase(),
  };
}

/**
 * Proration charges (a mid-cycle plan change) and $0 card-update
 * transactions aren't purchases: they're recorded, but grant nothing.
 */
const NON_PURCHASE_ORIGINS = new Set(["subscription_update", "subscription_payment_method_change"]);

export function normalizeCompletedTransaction(txn: PaddleTransaction, occurredAt: string): PaymentRecord {
  const { items, unknownPriceIds } = resolveItems(txn);
  return {
    provider: "paddle",
    transactionId: txn.id,
    userId: userIdFrom(txn.custom_data),
    subscriptionId: txn.subscription_id ?? null,
    customerId: txn.customer_id ?? null,
    items,
    unknownPriceIds,
    reason: reasonFor(txn, items),
    grantsCredits: !NON_PURCHASE_ORIGINS.has(txn.origin ?? ""),
    ...moneyFields(txn),
    occurredAt: txn.billed_at ?? occurredAt,
  };
}

export function normalizeFailedTransaction(txn: PaddleTransaction, occurredAt: string): FailedPaymentRecord {
  const { items } = resolveItems(txn);
  const failed = (txn.payments ?? [])
    .filter((p) => p.status === "error" || p.status === "failed")
    .sort((a, b) => Date.parse(b.created_at ?? "") - Date.parse(a.created_at ?? ""));
  return {
    provider: "paddle",
    transactionId: txn.id,
    userId: userIdFrom(txn.custom_data),
    subscriptionId: txn.subscription_id ?? null,
    customerId: txn.customer_id ?? null,
    item: items[0]?.item ?? null,
    reason: reasonFor(txn, items),
    failureReason: failed[0]?.error_code ?? null,
    attempts: Math.max(1, failed.length),
    ...moneyFields(txn),
    occurredAt,
  };
}

/**
 * Only an approved refund or chargeback moves money back. Paddle creates
 * auto-approved refunds as `approved` (adjustment.created) and the rest as
 * `pending_approval`, approved later (adjustment.updated); both paths land
 * here and the caller dedupes on the adjustment id.
 */
export function normalizeAdjustment(adj: PaddleAdjustment, occurredAt: string): RefundRecord | null {
  if (adj.action !== "refund" && adj.action !== "chargeback") return null;
  if (adj.status !== "approved") return null;
  const { amount, currency } = moneyFields(adj);
  return {
    provider: "paddle",
    refundId: adj.id,
    transactionId: adj.transaction_id,
    userId: null,
    subscriptionId: adj.subscription_id ?? null,
    customerId: adj.customer_id ?? null,
    amount: Math.abs(amount),
    currency,
    occurredAt: adj.updated_at ?? occurredAt,
  };
}

// ---------------------------------------------------------------------------
// REST API
// ---------------------------------------------------------------------------

export class PaddleApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string | null,
    detail: string,
  ) {
    super(`Paddle API ${status}${code ? ` (${code})` : ""}: ${detail}`);
    this.name = "PaddleApiError";
  }
}

async function paddleRequest<T>(method: "GET" | "POST" | "PATCH", path: string, body?: unknown): Promise<T> {
  const apiKey = process.env.PADDLE_API_KEY;
  if (!apiKey) throw new Error("PADDLE_API_KEY is not set");

  const res = await fetch(`${apiBase()}${path}`, {
    method,
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const json = (await res.json().catch(() => null)) as { data?: T; error?: { code?: string; detail?: string } } | null;
  if (!res.ok || !json?.data) {
    throw new PaddleApiError(res.status, json?.error?.code ?? null, json?.error?.detail ?? res.statusText);
  }
  return json.data;
}

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

export const paddleProvider: BillingProvider = {
  id: "paddle",

  isApiConfigured() {
    return Boolean(process.env.PADDLE_API_KEY);
  },

  buildCheckout({ item, userId, email, successUrl }): PaddleCheckoutDescriptor | null {
    const priceId = priceIdFor(item);
    if (!priceId || !process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN) return null;
    return { provider: "paddle", priceId, customerEmail: email, customData: { user_id: userId }, successUrl };
  },

  ownsSubscription(subscriptionId) {
    return subscriptionId.startsWith("sub_");
  },

  async cancelAtPeriodEnd(subscriptionId) {
    const sub = await paddleRequest<PaddleSubscription>("POST", `/subscriptions/${encodeURIComponent(subscriptionId)}/cancel`, {
      effective_from: "next_billing_period",
    });
    return normalizeSubscription(sub, new Date().toISOString());
  },

  async createPortalUrl(customerId, subscriptionId) {
    const session = await paddleRequest<{ urls?: { general?: { overview?: string } } }>(
      "POST",
      `/customers/${encodeURIComponent(customerId)}/portal-sessions`,
      subscriptionId ? { subscription_ids: [subscriptionId] } : {},
    );
    const url = session.urls?.general?.overview;
    if (!url) throw new Error("Paddle portal session has no overview URL");
    return url;
  },
};
