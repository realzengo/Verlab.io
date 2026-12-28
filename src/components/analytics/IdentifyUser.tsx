"use client";

import { useEffect } from "react";
import { analytics } from "@/lib/client/analytics";

// Ties PostHog's distinct_id to the real Supabase user id, on every route
// (marketing + app), so anonymous pre-signup activity and later
// authenticated activity land on one person profile. Resets on sign-out so
// a shared/public machine doesn't keep attributing events to the last user.
// Both libraries come after the page, so a visitor never waits for them.
export function IdentifyUser() {
  useEffect(() => {
    let gone = false;
    let stop: (() => void) | undefined;

    void analytics().then(async (posthog) => {
      if (!posthog || gone) return;
      // On the public site a browser that never signed in has nobody to name.
      if (location.hostname.endsWith("verlab.io") && !location.hostname.startsWith("app.") && !document.documentElement.hasAttribute("data-signed-in")) return;
      const { createClient } = await import("@/lib/supabase/client");
      if (gone) return;
      const supabase = createClient();

      supabase.auth.getUser().then(({ data: { user } }) => {
        if (user && posthog.get_distinct_id() !== user.id) posthog.identify(user.id, { email: user.email });
      });

      const { data } = supabase.auth.onAuthStateChange((event, session) => {
        if (event === "SIGNED_IN" && session?.user) {
          posthog.identify(session.user.id, { email: session.user.email });
        } else if (event === "SIGNED_OUT") {
          posthog.reset();
        }
      });
      stop = () => data.subscription.unsubscribe();
    });

    return () => {
      gone = true;
      stop?.();
    };
  }, []);

  return null;
}
