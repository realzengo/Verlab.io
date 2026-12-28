"use client";

import { useEffect, useId, useState } from "react";
import { TURNSTILE_PENDING_MESSAGE, TurnstileWidget, useTurnstile } from "@/components/security/Turnstile";
import type { FormEvent } from "react";
import { CircleCheck, TicketPercent, X } from "lucide-react";
import { Portal } from "@/components/ui/Portal";
import { CreditTopupPanel } from "@/components/pricing/CreditTopupPanel";
import { CODE_MAX, isValidCode } from "@/lib/validation";
import { useResetOnPageRestore } from "@/lib/hooks/useResetOnPageRestore";

interface TopUpModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Called after a promo code is successfully redeemed, e.g. to refresh a displayed balance. */
  onRedeemed?: () => void;
}

export type PackId = "500" | "1000" | "3000" | "10000";
type Badge = { label: string; tone: "primary" | "neutral" };

export const PACKS: { id: PackId; creditsNum: number; priceUsd: number; credits: string; price: string; perK: string; badge?: Badge }[] = [
  { id: "500", creditsNum: 500, priceUsd: 8, credits: "500 Credits", price: "$8.00", perK: "$16.00 / 1,000" },
  { id: "1000", creditsNum: 1000, priceUsd: 15, credits: "1,000 Credits", price: "$15.00", perK: "$15.00 / 1,000" },
  {
    id: "3000",
    creditsNum: 3000,
    priceUsd: 39,
    credits: "3,000 Credits",
    price: "$39.00",
    perK: "$13.00 / 1,000",
    badge: { label: "Most popular", tone: "primary" },
  },
  {
    id: "10000",
    creditsNum: 10000,
    priceUsd: 119,
    credits: "10,000 Credits",
    price: "$119.00",
    perK: "$11.90 / 1,000",
    badge: { label: "Best value", tone: "neutral" },
  },
];

/** "$16.00 / 1,000" -> "$16.00 per 1k" */
export function shortRate(perK: string) {
  return perK.replace(" / 1,000", " per 1k");
}

export function TopUpModal({ isOpen, onClose, onRedeemed }: TopUpModalProps) {
  const [checkingOutId, setCheckingOutId] = useState<PackId | null>(null);
  const [showPromoField, setShowPromoField] = useState(false);
  const [promoCode, setPromoCode] = useState("");
  const [redeeming, setRedeeming] = useState(false);
  const [redeemError, setRedeemError] = useState<string | null>(null);
  const [redeemSuccess, setRedeemSuccess] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [requiresSubscription, setRequiresSubscription] = useState(false);
  const turnstile = useTurnstile();

  const titleId = useId();

  useResetOnPageRestore(() => setCheckingOutId(null));

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  async function handleCheckout(packId: PackId) {
    setCheckoutError(null);
    setRequiresSubscription(false);
    if (!turnstile.ready) {
      setCheckoutError(TURNSTILE_PENDING_MESSAGE);
      return;
    }
    setCheckingOutId(packId);
    try {
      const res = await fetch("/api/checkout/credits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packId, turnstileToken: turnstile.consume() }),
      });
      const data = await res.json();

      if (!res.ok || !data.url) {
        setCheckoutError(data.error ?? "Could not start checkout");
        setRequiresSubscription(data.code === "no_active_subscription");
        setCheckingOutId(null);
        return;
      }

      window.location.href = data.url;
    } catch {
      setCheckoutError("Could not start checkout. Please try again.");
      setCheckingOutId(null);
    }
  }

  async function handleRedeem(event: FormEvent) {
    event.preventDefault();
    if (!promoCode.trim()) return;

    if (!isValidCode(promoCode)) {
      setRedeemError("Enter a valid promo code (letters, numbers, - and _ only).");
      return;
    }

    setRedeeming(true);
    setRedeemError(null);
    setRedeemSuccess(null);

    try {
      const res = await fetch("/api/promo-codes/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: promoCode.trim() }),
      });
      const data = await res.json();

      if (!res.ok) {
        setRedeemError(data.error ?? "Could not redeem promo code");
        return;
      }

      setRedeemSuccess(
        data.rewardType === "credits"
          ? `${data.rewardValue.toLocaleString()} credits added to your balance`
          : `Code redeemed for a ${data.rewardValue}% discount`
      );
      setPromoCode("");
      onRedeemed?.();
    } catch {
      setRedeemError("Could not redeem promo code. Please try again.");
    } finally {
      setRedeeming(false);
    }
  }

  return (
    <Portal>
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4 vs-scrim"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="vs-pop-in relative flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-[28px] bg-white shadow-(--vs-pop) dark:bg-[#0e0f12] sm:max-w-[900px] sm:rounded-[28px]"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-(--vs-fill-hover) text-heading outline-none transition-colors hover:bg-(--vs-line) focus-visible:ring-2 focus-visible:ring-primary sm:right-5 sm:top-5"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex-1 overflow-y-auto overscroll-contain px-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-7 sm:px-12 sm:pb-8 sm:pt-11">
          <div className="text-center">
            <h2 id={titleId} className="vs-title text-[30px] leading-none text-heading sm:text-[42px]">
              Buy credits
            </h2>
            <p className="mt-2 text-[14px] leading-5 text-subtle sm:mt-3 sm:text-[15px]">They never expire while your plan is active.</p>
          </div>

          <div className="mx-auto mt-4 w-full max-w-[430px] sm:mt-5">
            {redeemSuccess ? (
              <p role="status" className="flex min-h-11 items-center justify-center gap-2 rounded-[14px] bg-success-tint px-4 text-sm font-medium text-heading">
                <CircleCheck className="h-4 w-4 shrink-0 text-success" strokeWidth={2} />
                {redeemSuccess}
              </p>
            ) : (
              <>
                <form onSubmit={handleRedeem} className="topup-promo flex h-11 items-center gap-2.5 rounded-[14px] pl-3.5 pr-1.5">
                  <TicketPercent aria-hidden className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} />
                  {showPromoField ? (
                    <input
                      autoFocus
                      type="text"
                      aria-label="Promo code"
                      aria-invalid={redeemError !== null}
                      value={promoCode}
                      maxLength={CODE_MAX}
                      onChange={(event) => {
                        setPromoCode(event.target.value);
                        setRedeemError(null);
                      }}
                      placeholder="Enter your code"
                      className="h-full min-w-0 flex-1 bg-transparent text-base font-semibold uppercase text-heading outline-none placeholder:font-medium placeholder:normal-case placeholder:text-subtle sm:text-sm"
                    />
                  ) : (
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold">Have a promo code?</span>
                  )}
                  <button
                    key={showPromoField ? "apply" : "add"}
                    type={showPromoField ? "submit" : "button"}
                    onClick={showPromoField ? undefined : () => setShowPromoField(true)}
                    disabled={showPromoField && (redeeming || !promoCode.trim())}
                    className="vs-btn-invert h-8 shrink-0 cursor-pointer rounded-[9px] px-3.5 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:pointer-events-none disabled:opacity-50"
                  >
                    {showPromoField ? (redeeming ? "Applying…" : "Apply") : "Add"}
                  </button>
                </form>
                {redeemError && <p role="alert" className="mt-2 text-center text-[13px] leading-4 text-danger">{redeemError}</p>}
              </>
            )}
          </div>

          {checkoutError && (
            <p role="alert" className="mt-4 text-center text-sm leading-5 text-danger">
              {checkoutError}
              {requiresSubscription && (
                <>
                  {" "}
                  <a href="/pricing" className="font-medium underline underline-offset-2">
                    View plans
                  </a>
                </>
              )}
            </p>
          )}

          <CreditTopupPanel className="mt-4 sm:mt-6" onCheckoutPack={handleCheckout} checkingOutId={checkingOutId} />
          <TurnstileWidget onToken={turnstile.setToken} resetKey={turnstile.resetKey} className="mt-4" />
        </div>
      </div>
    </div>
    </Portal>
  );
}
