"use client";

import { useState } from "react";
import { Lock } from "lucide-react";
import { UpgradeModal } from "@/components/pricing/UpgradeModal";

/** Renders in place of NicheFinder for users without Pro or Scale -- see
 * requireNicheFinderAccess in src/lib/server/subscription.ts for the server-side
 * enforcement this mirrors. */
export function NicheFinderLocked() {
  const [showUpgrade, setShowUpgrade] = useState(false);

  return (
    <div className="flex min-h-[420px] flex-col items-center justify-center rounded-[26px] bg-(--vs-grey) px-6 py-16 text-center dark:bg-[#17191c]">
      <span className="flex h-14 w-14 items-center justify-center rounded-[16px] bg-(--vs-panel) text-heading dark:bg-white/10">
        <Lock className="h-6 w-6" strokeWidth={1.75} />
      </span>
      <h2 className="vs-title mt-5 text-[28px] leading-none text-heading sm:text-[40px]">Niche Finder is on Pro and Scale</h2>
      <p className="mt-3 max-w-sm text-balance text-[15px] leading-6 text-subtle">Upgrade to Pro to spot trending niches before they saturate.</p>
      <button type="button" onClick={() => setShowUpgrade(true)} className="vs-btn mt-6 h-12 px-7 text-[15px]">
        Upgrade to Pro
      </button>
      <UpgradeModal isOpen={showUpgrade} onClose={() => setShowUpgrade(false)} initialTab="plan" />
    </div>
  );
}
