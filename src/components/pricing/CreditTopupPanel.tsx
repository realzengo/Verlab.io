"use client";

import { Check, Coins, Loader2, Lock, Tag } from "lucide-react";
import { cn } from "@/lib/utils";
import { PACKS, type PackId } from "@/components/TopUpModal";
import { IMAGE_MODEL_PRICING, getVideoGenerationCost } from "@/lib/config/pricing";

// Cheapest real per-generation cost for the two tools called out in every
// row's feature checklist -- Nano Banana Pro at its lowest resolution tier,
// and Seedance 2 at 720p/5s (the flagship image/video pairing this app
// charges credits for -- see src/lib/config/pricing.ts). Computed once from
// the same tables the generation routes bill against, so this copy can never
// drift out of sync with what a credit actually buys.
const CHEAPEST_IMAGE_CREDITS = IMAGE_MODEL_PRICING["Nano Banana Pro"].resolutionCredits!["512px"]!;
const CHEAPEST_VIDEO_CREDITS = getVideoGenerationCost({ model: "Seedance 2", durationSeconds: 5, outputs: 1, resolution: "720p" });

// 500-credit pack's own rate ($8.00 / 0.5 = $16.00/1000) is the highest
// (worst) rate in the lineup -- the anchor every other pack's "Save X%"
// badge is measured against.
const BASE_RATE_PER_1000_USD = 16;

function listPriceUsd(credits: number): number {
  return (credits / 1000) * BASE_RATE_PER_1000_USD;
}

function savePercent(credits: number, priceUsd: number): number {
  const list = listPriceUsd(credits);
  if (list <= 0) return 0;
  return Math.round(((list - priceUsd) / list) * 100);
}

/** "$8.00" -> "$8", "$178.50" stays "$178.50" -- whole-dollar pack prices read cleaner without a trailing ".00". */
function formatUsd(amount: number): string {
  return `$${amount.toFixed(2).replace(/\.00$/, "")}`;
}

const CHIP = "inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-semibold leading-none";

function PackRow({ pack, onCheckout, disabled, loading }: { pack: (typeof PACKS)[number]; onCheckout: (packId: PackId) => void; disabled: boolean; loading: boolean }) {
  const percent = savePercent(pack.creditsNum, pack.priceUsd);
  const popular = pack.badge?.tone === "primary";
  const best = pack.badge?.tone === "neutral";
  const buys = [
    { count: Math.floor(pack.creditsNum / CHEAPEST_IMAGE_CREDITS), text: "Nano Banana Pro images" },
    { count: Math.floor(pack.creditsNum / CHEAPEST_VIDEO_CREDITS), text: "Seedance 2.0 videos", detail: ", 720p 5s" },
  ];

  return (
    <li className={cn("topup-row grid overflow-hidden gap-x-6 gap-y-3 p-4 sm:grid-cols-[minmax(0,1fr)_216px] sm:px-5 sm:py-[18px]", popular && "topup-row-popular", best && "sm:py-7")}>
      <div className="flex min-w-0 flex-col justify-center">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
          <h3 className="mr-1 text-[20px] min-[385px]:text-[22px] font-bold leading-7 tracking-[-0.03em] tabular-nums text-heading sm:text-[26px] sm:leading-8">{pack.creditsNum.toLocaleString("en-US")} credits</h3>
          <span className={cn(CHIP, "topup-rate tabular-nums text-heading", pack.badge && "max-sm:hidden")}>
            <Coins className="h-3.5 w-3.5" strokeWidth={1.75} />
            $1 = {Math.round(pack.creditsNum / pack.priceUsd)} credits
          </span>
          {popular && <span className={cn(CHIP, "bg-[#1a73ee] text-white")}>Most popular</span>}
          {best && (
            <span className={cn(CHIP, "bg-[#1a73ee]/12 text-[#0b5ed6] dark:bg-[#3d8bff]/16 dark:text-[#8dbdff] sm:hidden")}>
              <Tag className="h-3 w-3 fill-current" /> Best value
            </span>
          )}
          {percent > 0 && <span className={cn(CHIP, "topup-off tabular-nums text-white")}>−{percent}%</span>}
        </div>
        <ul className="mt-2 flex flex-col gap-1">
          {buys.map((item) => (
            <li key={item.text} className="flex items-start gap-2 text-[13px] leading-5 tabular-nums text-subtle sm:text-[14px]">
              <Check className="mt-[3px] h-3.5 w-3.5 shrink-0" strokeWidth={2.25} />
              <span>
                Up to {item.count.toLocaleString("en-US")} {item.text}
                {item.detail && <span className="max-[359px]:hidden">{item.detail}</span>}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className={cn("flex flex-col justify-center gap-2.5 max-sm:contents", best && "sm:-my-7 sm:justify-between sm:border-l sm:border-(--vs-line-soft) sm:py-5 sm:pl-6")}>
        {best && (
          <span className={cn(CHIP, "max-sm:hidden self-end bg-[#1a73ee]/12 text-[#0b5ed6] dark:bg-[#3d8bff]/16 dark:text-[#8dbdff]")}>
            <Tag className="h-3 w-3 fill-current" /> Best value
          </span>
        )}
        <div className="flex gap-2.5 max-sm:items-center max-sm:justify-between sm:flex-col">
          <p className="flex items-baseline gap-2 text-[22px] font-bold leading-7 tracking-[-0.03em] tabular-nums text-heading sm:justify-end">
            {percent > 0 && <s className="text-[#e0245e] decoration-2 dark:text-[#ff4d7e]">{formatUsd(listPriceUsd(pack.creditsNum))}</s>}
            {formatUsd(pack.priceUsd)}
          </p>
          <button
            type="button"
            onClick={() => onCheckout(pack.id)}
            disabled={disabled}
            aria-label={`Purchase ${pack.creditsNum.toLocaleString("en-US")} credits for ${formatUsd(pack.priceUsd)}`}
            className={cn(
              best ? "vs-btn" : "vs-btn-invert",
              "h-11 w-[52%] cursor-pointer sm:w-full rounded-[12px] text-[15px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-(--app-canvas) disabled:pointer-events-none",
              disabled && !loading && "opacity-50"
            )}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Opening checkout…
              </>
            ) : (
              "Purchase"
            )}
          </button>
        </div>
      </div>
    </li>
  );
}

/** The credit packs, biggest first, each with its own Purchase button. */
export function CreditTopupPanel({ onCheckoutPack, checkingOutId, className }: { onCheckoutPack: (packId: PackId) => void; checkingOutId: PackId | null; className?: string }) {
  return (
    <div className={cn("mx-auto w-full max-w-[800px]", className)}>
      <ul className="flex flex-col gap-2">
        {[...PACKS].reverse().map((pack) => (
          <PackRow key={pack.id} pack={pack} onCheckout={onCheckoutPack} disabled={checkingOutId !== null} loading={checkingOutId === pack.id} />
        ))}
      </ul>
      <p className="mt-4 flex items-center justify-center gap-1.5 text-[13px] text-subtle">
        <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
        Secure checkout, payments are encrypted
      </p>
    </div>
  );
}
