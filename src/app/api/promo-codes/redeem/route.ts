import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { grantCredits } from "@/lib/server/credits";
import { PromoCodeError, releasePromoCode, validateAndUsePromoCode } from "@/lib/server/promo-codes";
import { checkRateLimit, rateLimitedResponse } from "@/lib/server/rate-limit";
import { serverError } from "@/lib/server/api-error";
import { isValidCode } from "@/lib/validation";

export async function POST(request: NextRequest): Promise<NextResponse> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  // Redemption itself is now one-per-user (see redeem_promo_code()), so this
  // is just a brake on brute-forcing/guessing codes, not the actual
  // double-redemption guard.
  if (!(await checkRateLimit(`promo-redeem:${user.id}`, 5, 60))) {
    return rateLimitedResponse();
  }

  let body: { code?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.code || typeof body.code !== "string" || !body.code.trim()) {
    return NextResponse.json({ error: "code is required" }, { status: 400 });
  }

  if (!isValidCode(body.code)) {
    return NextResponse.json({ error: "Invalid promo code format" }, { status: 400 });
  }

  try {
    const redemption = await validateAndUsePromoCode(body.code.trim(), user.id);

    if (redemption.rewardType === "credits") {
      let balance: number;
      try {
        balance = await grantCredits(user.id, redemption.rewardValue, "Promo code redemption", "promo.redeem");
      } catch (grantError) {
        // Nothing was granted, so give the code back: it can be used only once.
        await releasePromoCode(body.code.trim(), user.id);
        throw grantError;
      }
      return NextResponse.json({ rewardType: redemption.rewardType, rewardValue: redemption.rewardValue, balance });
    }

    return NextResponse.json({ rewardType: redemption.rewardType, rewardValue: redemption.rewardValue });
  } catch (error) {
    if (error instanceof PromoCodeError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return serverError("promo-codes/redeem", error, "Could not redeem promo code. Please try again.");
  }
}
