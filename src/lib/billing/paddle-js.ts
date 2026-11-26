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

/** Listeners for the overlay closing, so callers can reset their buttons. */
const closeListeners = new Set<() => void>();

let ready: Promise<PaddleGlobal> | null = null;

function loadPaddle(): Promise<PaddleGlobal> {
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
          if (event.name === "checkout.closed") closeListeners.forEach((listener) => listener());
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
    const listener = () => {
      closeListeners.delete(listener);
      onClose();
    };
    closeListeners.add(listener);
  }
  paddle.Checkout.open({
    items: [{ priceId: checkout.priceId, quantity: 1 }],
    customer: checkout.customerEmail ? { email: checkout.customerEmail } : undefined,
    customData: checkout.customData,
    settings: { displayMode: "overlay", successUrl: checkout.successUrl, theme: "light" },
  });
}
