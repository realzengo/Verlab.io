"use client";

import Image from "next/image";
import { Portal } from "@/components/ui/Portal";
import { createClient } from "@/lib/supabase/client";

/**
 * Signs out, then leaves for the home page with a full page load. Show
 * <SignOutScreen /> before calling it. A slow or offline auth server can't
 * trap anyone here: the local session is cleared either way, and the wait is
 * capped. The full load (not a client-side push) drops every bit of the
 * signed-in app state, and the screen stays up until the new page paints.
 */
export async function signOutAndLeave(): Promise<void> {
  try {
    await Promise.race([createClient().auth.signOut(), new Promise((resolve) => setTimeout(resolve, 5000))]);
  } catch (error) {
    console.error("[logout] Sign-out request failed:", error);
  }
  window.location.replace("/");
}

// Covers the whole app the moment "Log out" is pressed and stays up until the
// browser has loaded the signed-out page. Without it, signing out clears the
// user first, so the account menu sat open for a beat with a "?" avatar, no
// name and stale credits while the redirect caught up.
export function SignOutScreen() {
  return (
    <Portal>
      <div
        role="status"
        aria-live="polite"
        className="fixed inset-0 z-[100] flex animate-[admin-fade-in_160ms_ease-out_both] flex-col items-center justify-center gap-6 bg-(--app-canvas)"
      >
        <span className="relative block h-10 w-[135px]">
          <Image
            src="/logo-full-light.png"
            alt="Verlab Studio"
            width={600}
            height={178}
            priority
            draggable={false}
            className="h-10 w-auto dark:hidden"
          />
          <Image
            src="/logo-full-dark.png"
            alt="Verlab Studio"
            width={600}
            height={178}
            priority
            draggable={false}
            className="hidden h-10 w-auto dark:block"
          />
        </span>
        <span className="flex items-center gap-2.5 text-[14px] font-medium text-subtle">
          <span
            aria-hidden="true"
            className="h-4 w-4 animate-spin rounded-full border-2 border-(--app-fill-strong) border-t-primary"
          />
          Signing out…
        </span>
      </div>
    </Portal>
  );
}
