import { createAdminClient } from "@/lib/supabase/admin";
import type { PromoRewardType } from "@/lib/types";

export class PromoCodeError extends Error {}

export interface PromoRedemption {
  rewardType: PromoRewardType;
  rewardValue: number;
}

/**
 * Validates a promo code and atomically increments its used_count via the
 * redeem_promo_code() Postgres function (see 20260725150000_promo_codes.sql,
 * extended by 20260816130000_promo_code_redemptions.sql) -- the lookup,
 * active/expiry/max-uses/already-redeemed-by-this-user checks, the
 * increment, and the per-user redemption record all happen in one
 * statement, so two concurrent redemptions (of a near-exhausted code, or by
 * the same user twice) can't both succeed. The RPC raises the exact
 * user-facing message this re-throws unchanged.
 */
export async function validateAndUsePromoCode(code: string, userId: string): Promise<PromoRedemption> {
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("redeem_promo_code", { p_code: code, p_user_id: userId }).single();

  if (error) {
    throw new PromoCodeError(error.message);
  }

  const row = data as { reward_type: string; reward_value: number };

  return {
    rewardType: row.reward_type as PromoRewardType,
    rewardValue: row.reward_value,
  };
}

/**
 * Undoes validateAndUsePromoCode when the reward couldn't be granted. The
 * redemption row goes first: it's what stops this user from trying again.
 */
export async function releasePromoCode(code: string, userId: string): Promise<void> {
  const admin = createAdminClient();
  const { data: promo, error } = await admin.from("promo_codes").select("id, used_count").eq("code", code.toUpperCase()).maybeSingle();
  if (error || !promo) {
    console.error("[promo-codes] couldn't release a redemption:", error ?? `code ${code} not found`);
    return;
  }
  const { error: deleteError } = await admin.from("promo_code_redemptions").delete().eq("promo_code_id", promo.id).eq("user_id", userId);
  if (deleteError) {
    console.error("[promo-codes] couldn't release a redemption:", deleteError);
    return;
  }
  // Only if nobody else redeemed in between; being one use short is harmless.
  await admin
    .from("promo_codes")
    .update({ used_count: Math.max(0, promo.used_count - 1) })
    .eq("id", promo.id)
    .eq("used_count", promo.used_count);
}
