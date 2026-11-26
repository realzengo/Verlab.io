import type { Metadata } from "next";
import { PayScreen } from "./PayScreen";

// Paddle's "default payment link" (Paddle > Checkout > Checkout
// configuration), set to https://app.verlab.io/pay. Paddle sends customers
// here with ?_ptxn=txn_... from payment links, invoices and the "update
// payment method" links in its subscription emails, and Paddle.js opens that
// transaction's checkout as soon as it initializes.
//
// Public on purpose (see /pay in src/proxy.ts): the customer may not be
// signed in, and this page shows nothing about the account. Paddle owns the
// checkout; credits and plan changes still only come from the webhook.

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

const TRANSACTION_ID = /^txn_[a-z\d]{26}$/;

export default async function PayPage({
  searchParams,
}: {
  searchParams: Promise<{ _ptxn?: string | string[] }>;
}) {
  const { _ptxn } = await searchParams;
  const hasTransaction = typeof _ptxn === "string" && TRANSACTION_ID.test(_ptxn);
  return <PayScreen hasTransaction={hasTransaction} />;
}
