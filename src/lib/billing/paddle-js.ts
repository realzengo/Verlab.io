// Browser-side Paddle.js v2. Loaded from Paddle's CDN (their requirement)
// only when someone actually starts a checkout, never on page load, so no
// billing script runs on pages where nobody is buying.
import type { PaddleCheckoutDescriptor } from "@/lib/billing/types";

const PADDLE_JS_SRC = "https://cdn.paddle.com/paddle/v2/paddle.js";

interface PaddleEventData {
  name?: string;
}

interface PaddleGlobal {
  Environment: { set(env: "sandbox"): void };
  Initialize(options: { token: string; eventCallback?: (event: PaddleEventData) => void }): void;
  Checkout: {
    open(options: {
      items: { priceId: string; quantity: number }[];
      customer?: { email: string };
      customData?: Record<string, string>;
      settings?: { displayMode?: "overlay" | "inline"; successUrl?: string; theme?: "light" | "dark"; allowLogout?: boolean };
    }): void;
  };
}

declare global {
  interface Window {
    Paddle?: PaddleGlobal;
  }
}

type PaddleEventListener = (event: PaddleEventData) => void;

/** Everyone listening to Paddle.js events on this page (see onPaddleEvent). */
const eventListeners = new Set<PaddleEventListener>();

/**
 * Subscribes to Paddle.js events ("checkout.completed", "checkout.closed",
 * ...). Returns the unsubscribe function. Paddle.js only takes one
 * eventCallback per page, so this fans it out.
 */
export function onPaddleEvent(listener: PaddleEventListener): () => void {
  eventListeners.add(listener);
  return () => {
    eventListeners.delete(listener);
  };
}

let ready: Promise<PaddleGlobal> | null = null;

/**
 * Loads and initializes Paddle.js (once per page). On a page whose URL has
 * `?_ptxn=txn_...`, initializing is all it takes: Paddle.js then opens that
 * transaction's checkout by itself (see src/app/pay).
 */
export function loadPaddle(): Promise<PaddleGlobal> {
  const token = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN;
  if (!token) return Promise.reject(new Error("NEXT_PUBLIC_PADDLE_CLIENT_TOKEN is not set"));

  ready ??= new Promise<PaddleGlobal>((resolve, reject) => {
    const init = () => {
      const paddle = window.Paddle;
      if (!paddle) {
        reject(new Error("Paddle.js loaded without a Paddle global"));
        return;
      }
      if (process.env.NEXT_PUBLIC_PADDLE_ENV === "sandbox") paddle.Environment.set("sandbox");
      // Initialize may only run once per page.
      paddle.Initialize({
        token,
        eventCallback: (event) => {
          eventListeners.forEach((listener) => listener(event));
        },
      });
      resolve(paddle);
    };

    if (window.Paddle) {
      init();
      return;
    }
    const script = document.createElement("script");
    script.src = PADDLE_JS_SRC;
    script.async = true;
    script.onload = init;
    script.onerror = () => reject(new Error("Couldn't load Paddle.js"));
    document.head.appendChild(script);
  }).catch((error) => {
    ready = null; // let the next click try again
    throw error;
  });

  return ready;
}

/**
 * Opens Paddle's overlay. Resolves once it's on screen; Paddle sends the
 * buyer to `successUrl` when payment completes. `onClose` runs if they shut
 * the overlay without paying.
 */
export async function openPaddleCheckout(checkout: PaddleCheckoutDescriptor, onClose?: () => void): Promise<void> {
  const paddle = await loadPaddle();
  if (onClose) {
    const unsubscribe = onPaddleEvent((event) => {
      if (event.name !== "checkout.closed") return;
      unsubscribe();
      onClose();
    });
  }
  paddle.Checkout.open({
    items: [{ priceId: checkout.priceId, quantity: 1 }],
    customer: checkout.customerEmail ? { email: checkout.customerEmail } : undefined,
    customData: checkout.customData,
    settings: { displayMode: "overlay", successUrl: checkout.successUrl, theme: "light" },
  });
}
