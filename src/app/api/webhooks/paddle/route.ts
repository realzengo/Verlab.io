import { NextRequest, NextResponse, after } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  normalizeAdjustment,
  normalizeCompletedTransaction,
  normalizeFailedTransaction,
  normalizeSubscription,
  verifyPaddleSignature,
  type PaddleAdjustment,
  type PaddleEvent,
  type PaddleSubscription,
  type PaddleTransaction,
} from "@/lib/server/billing/paddle";
import {
  applySubscription,
  recordFailedPayment,
  recordPayment,
  recordRefund,
  UnattributedBillingObjectError,
} from "@/lib/server/billing/sync";
import { reportBillingError } from "@/lib/server/billing-alerts";

type AdminClient = ReturnType<typeof createAdminClient>;

/**
 * Paddle Billing webhook. Subscribe the notification destination to:
 *   subscription.created, subscription.updated, subscription.canceled,
 *   transaction.completed, transaction.payment_failed,
 *   adjustment.created, adjustment.updated
 *
 * Not behind Supabase auth (proxy.ts's matcher only covers /app, /admin,
 * /login, /signup): the Paddle-Signature check IS the auth.
 *
 * Credits are granted only on transaction.completed, which fires once per
 * successful charge (first purchase, renewal or credit pack).
 * subscription.* events only keep the profile's plan and status in sync.
 *
 * Events are processed inline, within Paddle's 5-second budget, so a
 * failure can answer 500 and Paddle retries it (live: up to 60 attempts
 * over about two days). That retry is the safety net, so nothing answers 200
 * unless the event is stored and handled, or can never succeed (bad
 * signature, no Verlab user behind it).
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  const secret = process.env.PADDLE_WEBHOOK_SECRET;
  if (!secret) {
    after(() => reportBillingError({ source: "billing_webhook", stage: "config", error: new Error("PADDLE_WEBHOOK_SECRET is not set") }));
    return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });
  }

  // The signature covers the exact raw bytes: read text(), never json().
  const body = await request.text();
  if (!verifyPaddleSignature(body, request.headers.get("paddle-signature"), secret)) {
    console.error("[paddle webhook] Rejected delivery: bad or missing signature");
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let event: PaddleEvent;
  try {
    event = JSON.parse(body) as PaddleEvent;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (typeof event?.event_id !== "string" || typeof event?.event_type !== "string") {
    return NextResponse.json({ error: "Missing event_id or event_type" }, { status: 400 });
  }

  const admin = createAdminClient();

  // Dedupe on Paddle's event id. A redelivery of an event we already
  // finished acks straight away; one that failed part-way is processed again
  // (every handler is idempotent).
  const { error: insertError } = await admin
    .from("billing_webhook_events")
    .insert({ id: event.event_id, provider: "paddle", type: event.event_type, payload: event });
  if (insertError) {
    if (insertError.code !== "23505") {
      after(() =>
        reportBillingError({ source: "billing_webhook", stage: "log_event", error: insertError, eventId: event.event_id, eventType: event.event_type }),
      );
      return NextResponse.json({ error: "Could not store event" }, { status: 500 });
    }
    const { data: existing } = await admin.from("billing_webhook_events").select("processed_at").eq("id", event.event_id).maybeSingle();
    if (existing?.processed_at) return NextResponse.json({ received: true, deduped: true });
  }

  try {
    await processEvent(admin, event);
  } catch (error) {
    const retryable = !(error instanceof UnattributedBillingObjectError);
    after(() =>
      reportBillingError({
        source: "billing_webhook",
        stage: retryable ? "process_event" : "attribute_event",
        error,
        eventId: event.event_id,
        eventType: event.event_type,
        objectId: objectIdOf(event),
      }),
    );
    if (retryable) return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }

  const { error: markError } = await admin
    .from("billing_webhook_events")
    .update({ processed_at: new Date().toISOString() })
    .eq("id", event.event_id);
  if (markError) {
    // Handled, just not marked: a redelivery reprocesses idempotently.
    console.error("[paddle webhook] Couldn't mark event processed:", event.event_id, markError.message);
  }

  return NextResponse.json({ received: true });
}

async function processEvent(admin: AdminClient, event: PaddleEvent): Promise<void> {
  switch (event.event_type) {
    case "subscription.created":
    case "subscription.updated":
    case "subscription.canceled":
      await applySubscription(admin, normalizeSubscription(event.data as PaddleSubscription, event.occurred_at));
      return;
    case "transaction.completed":
      await recordPayment(admin, normalizeCompletedTransaction(event.data as PaddleTransaction, event.occurred_at));
      return;
    case "transaction.payment_failed":
      await recordFailedPayment(admin, normalizeFailedTransaction(event.data as PaddleTransaction, event.occurred_at));
      return;
    case "adjustment.created":
    case "adjustment.updated": {
      const refund = normalizeAdjustment(event.data as PaddleAdjustment, event.occurred_at);
      if (refund) await recordRefund(admin, refund);
      return;
    }
    default:
      return;
  }
}

function objectIdOf(event: PaddleEvent): string | null {
  const id = (event.data as { id?: unknown } | null)?.id;
  return typeof id === "string" ? id : null;
}
