import type { Metadata } from "next";
import { AffiliatePage } from "@/components/landing/AffiliatePage";

export const metadata: Metadata = {
  title: "Affiliates, Verlab AI",
  description: "The Verlab affiliate program is coming soon. Join the waitlist for early access.",
};

export default function Affiliates() {
  return (
    <AffiliatePage />
  );
}
