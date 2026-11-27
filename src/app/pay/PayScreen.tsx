"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { loadPaddle, onPaddleEvent } from "@/lib/billing/paddle-js";

type State = "loading" | "open" | "closed" | "completed" | "failed" | "invalid";

// Paddle.js normally has the checkout up within a couple of seconds. If it
// never appears (an expired or already-paid link, a blocked script), stop
// spinning and say so.
const OPEN_TIMEOUT_MS = 15_000;

// The /app/... form on purpose: the proxy only maps the clean dashboard URLs
// (/, /settings/...) onto /app/... on app.verlab.io, while /app/... works on
// any host (on app.verlab.io it redirects to the clean URL). /pay is also
// opened elsewhere, e.g. through a dev tunnel, where "/settings" is a 404.
const DASHBOARD_HREF = "/app";
const SUBSCRIPTION_SETTINGS_HREF = "/app/settings/subscription";

/**
 * Starts Paddle.js and lets it open the checkout for the `_ptxn` in the URL.
 * It does that by itself on initialize, so this never calls Checkout.open
 * (which would take priority over the link). The page behind the overlay
 * only reflects where the customer got to.
 */
export function PayScreen({ hasTransaction }: { hasTransaction: boolean }) {
  const [state, setState] = useState<State>(hasTransaction ? "loading" : "invalid");

  useEffect(() => {
    if (!hasTransaction) return;
    let completed = false;
    let loaded = false;

    const unsubscribe = onPaddleEvent((event) => {
      if (event.name === "checkout.loaded") {
        loaded = true;
        setState("open");
      } else if (event.name === "checkout.completed") {
        completed = true;
        setState("completed");
      } else if (event.name === "checkout.closed" && !completed) {
        // Closing Paddle's success screen can send this too; a finished
        // payment stays finished.
        setState("closed");
      }
    });

    loadPaddle().catch(() => setState("failed"));
    const timer = setTimeout(() => {
      if (!loaded) setState((current) => (current === "loading" ? "failed" : current));
    }, OPEN_TIMEOUT_MS);

    return () => {
      unsubscribe();
      clearTimeout(timer);
    };
  }, [hasTransaction]);

  const reload = () => window.location.reload();

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center gap-5 bg-app px-4 text-center">
      {state === "loading" && (
        <Message
          icon={<Loader2 className="h-8 w-8 animate-spin text-primary" />}
          title="Opening secure checkout…"
          body="Hang tight, this only takes a few seconds."
        />
      )}

      {state === "open" && (
        <Message
          title="Checkout is open"
          body="Finish up in the secure Paddle window."
        />
      )}

      {state === "completed" && (
        <>
          <Message
            icon={<CheckCircle2 className="h-10 w-10 text-success" />}
            title="All done"
            body="Thanks, that's taken care of. Any change to your plan or credits shows up on your account within a minute."
          />
          <Button href={DASHBOARD_HREF} variant="primary">
            Go to dashboard
          </Button>
        </>
      )}

      {state === "closed" && (
        <>
          <Message
            title="Checkout closed"
            body="Nothing was charged. You can reopen it whenever you're ready."
          />
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button onClick={reload} variant="primary">
              Reopen checkout
            </Button>
            <Button href={DASHBOARD_HREF} variant="ghost">
              Go to dashboard
            </Button>
          </div>
        </>
      )}

      {state === "failed" && (
        <>
          <Message
            icon={<AlertCircle className="h-10 w-10 text-danger" />}
            title="Checkout didn't open"
            body="The link may have expired or already been used. Try again, or contact us and we'll sort it out."
          />
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button onClick={reload} variant="primary">
              Try again
            </Button>
            <Button href="/contact" variant="ghost">
              Contact us
            </Button>
          </div>
        </>
      )}

      {state === "invalid" && (
        <>
          <Message
            icon={<AlertCircle className="h-10 w-10 text-danger" />}
            title="This payment link isn't complete"
            body="Open the link from your email again, or manage your plan from your account settings."
          />
          <Button href={SUBSCRIPTION_SETTINGS_HREF} variant="primary">
            Go to settings
          </Button>
        </>
      )}
    </div>
  );
}

function Message({ icon, title, body }: { icon?: ReactNode; title: string; body: string }) {
  return (
    <>
      {icon}
      <div>
        <h1 className="text-lg font-semibold text-heading">{title}</h1>
        <p className="mt-1.5 max-w-sm text-sm text-body">{body}</p>
      </div>
    </>
  );
}
