// Shapes shared by the checkout API routes and the browser. Safe to import
// from client code.

/**
 * Everything the browser needs to open Paddle's overlay checkout. The server
 * builds it (it picks the price and stamps the user id), so the client never
 * chooses what is sold or who it's for.
 */
export interface PaddleCheckoutDescriptor {
  provider: "paddle";
  priceId: string;
  customerEmail: string | null;
  /** Copied by Paddle onto the transaction and the subscription it creates. */
  customData: { user_id: string };
  successUrl: string;
}

export type CheckoutDescriptor = PaddleCheckoutDescriptor;

/** Error codes the checkout routes return alongside a message. */
export type CheckoutErrorCode = "billing_unavailable" | "no_active_subscription";
