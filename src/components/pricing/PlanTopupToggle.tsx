"use client";

import { motion } from "framer-motion";

export type PlanTopupTab = "plan" | "topup";

const TABS: { id: PlanTopupTab; label: string }[] = [
  { id: "plan", label: "Upgrade Plan" },
  { id: "topup", label: "Top-up Credits" },
];

export function PlanTopupToggle({
  activeTab,
  onChange,
}: {
  activeTab: PlanTopupTab;
  onChange: (tab: PlanTopupTab) => void;
}) {
  return (
    <div className="flex w-full justify-center mb-10">
      <div className="inline-flex h-10 items-center vs-edge rounded-full p-[3px]">
        {TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onChange(t.id)}
              className="relative h-full rounded-full px-4 text-[13px] font-medium transition-colors duration-300"
            >
              {active && (
                <motion.span
                  layoutId="plan-topup-pill"
                  transition={{ type: "spring", stiffness: 500, damping: 34, mass: 0.9 }}
                  className="absolute inset-0 rounded-full bg-[#131416] dark:bg-white"
                />
              )}
              <span className={active ? "relative text-white dark:text-[#131416]" : "relative text-subtle hover:text-heading"}>
                {t.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
