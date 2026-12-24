import "server-only";
import { timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

/**
 * The one check every scheduled route uses. Vercel Cron sends
 * `Authorization: Bearer $CRON_SECRET` on its own once CRON_SECRET is set, so
 * that is the only thing accepted. The x-vercel-cron header is NOT proof of
 * anything: any caller can send it, and trusting it let strangers trigger the
 * scrapers and billing jobs.
 */
export function isCronAuthorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  const header = request.headers.get("authorization");
  if (!secret || !header) return false;

  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(header);
  return expected.length === received.length && timingSafeEqual(expected, received);
}
