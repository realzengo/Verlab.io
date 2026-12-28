import { later } from "@/components/ui/later";

// The two payment popups, used all over the app but opened now and then.
export const UpgradeModal = later(() => import("./UpgradeModal").then((file) => file.UpgradeModal));
export const TopUpModal = later(() => import("@/components/TopUpModal").then((file) => file.TopUpModal));
