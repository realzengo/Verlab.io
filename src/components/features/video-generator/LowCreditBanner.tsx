import { ArrowRight } from "lucide-react";

interface LowCreditBannerProps {
  balance: number;
  cost: number;
  onTopUp: () => void;
}

export function LowCreditBanner({ balance, cost, onTopUp }: LowCreditBannerProps) {
  const share = Math.min(100, Math.max(4, (balance / Math.max(cost, 1)) * 100));
  return (
    <div role="alert" className="mt-2 rounded-[18px] bg-(--vs-grey) p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-heading">Low credit balance</p>
        <p className="text-[13px] font-semibold tabular-nums text-heading">
          {balance.toLocaleString("en-US")} <span className="font-medium text-subtle">/ {cost.toLocaleString("en-US")}</span>
        </p>
      </div>
      <div aria-hidden className="mt-3 h-1.5 overflow-hidden rounded-full bg-heading/10">
        <div className="h-full rounded-full bg-[#ff9d2e]" style={{ width: `${share}%` }} />
      </div>
      <p className="mt-2.5 text-[13px] leading-5 text-subtle">
        You have {balance} credit{balance === 1 ? "" : "s"} left, this generation needs {cost}.
      </p>
      <button type="button" onClick={onTopUp} className="vs-btn mt-3 flex! h-11 w-full text-sm">
        Top up credits <ArrowRight className="h-4 w-4" />
      </button>
    </div>
  );
}
