"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { safeNextPath } from "@/lib/safe-next";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  TriangleAlert,
} from "lucide-react";
import { usePostHog } from "posthog-js/react";
import { GoogleIcon } from "@/components/auth/GoogleIcon";
import {
  AUTH_INPUT_CLASSES,
  AUTH_OAUTH_BUTTON_CLASSES,
  AUTH_SIGNIN_BUTTON_CLASSES,
} from "@/components/auth/authStyles";
import { createClient } from "@/lib/supabase/client";
import { useResetOnPageRestore } from "@/lib/hooks/useResetOnPageRestore";
import { EMAIL_MAX, isValidEmail } from "@/lib/validation";
import { markPendingSignup, trackWhopEvent } from "@/lib/analytics/whop";
import { TURNSTILE_PENDING_MESSAGE, TurnstileWidget, useTurnstile } from "@/components/security/Turnstile";

const FADE_TRANSITION = { duration: 0.2, ease: [0.4, 0, 0.2, 1] as const };

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNextPath(searchParams.get("next"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const turnstile = useTurnstile();
  const posthog = usePostHog();

  useResetOnPageRestore(() => {
    setIsSubmitting(false);
    setIsGoogleLoading(false);
  });

  async function handleGoogleSignIn() {
    setError(null);
    setIsGoogleLoading(true);
    posthog?.capture("google_auth_started", { context: "signup" });
    markPendingSignup();

    const supabase = createClient();
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });

    if (oauthError) {
      setError(oauthError.message);
      setIsGoogleLoading(false);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!isValidEmail(email)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!turnstile.ready) {
      setError(TURNSTILE_PENDING_MESSAGE);
      return;
    }

    setIsSubmitting(true);

    const supabase = createClient();
    // Tags the confirmation-link redirect so IdentifyUser can tell a fresh
    // signup from a login once the link is clicked -- possibly in a
    // different tab/browser than this one, so sessionStorage (used for the
    // OAuth path) can't reach it; see markPendingSignup/consumeSignupSignal.
    const redirectUrl = new URL(next, window.location.origin);
    redirectUrl.searchParams.set("signup", "1");
    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl.toString(),
        // Supabase checks this when CAPTCHA protection is on (undefined when
        // Turnstile is off).
        captchaToken: turnstile.consume(),
      },
    });

    if (signUpError) {
      setError(signUpError.message);
      setIsSubmitting(false);
      return;
    }

    posthog?.capture("sign_up_submitted", { method: "email" });

    // If email confirmation is off, Supabase returns a session immediately
    // -- this is unambiguously a fresh signup, so track it directly here
    // rather than routing it through IdentifyUser's generic signal.
    if (data.session) {
      trackWhopEvent("complete_registration", { email, external_id: data.session.user.id, event_id: data.session.user.id });
      router.push(next);
      router.refresh();
      return;
    }

    setConfirmationSent(true);
    setIsSubmitting(false);
  }

  const content = confirmationSent ? (
    <motion.div
      key="confirmation"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={FADE_TRANSITION}
      className="text-center"
    >
      <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-[#1a4bff]/10 text-primary">
        <CheckCircle2 className="h-6 w-6" />
      </div>
      <h1 className="vs-title text-balance text-[38px] leading-[0.98] text-heading sm:text-[44px]">
        Check your inbox
      </h1>
      <p className="mt-1.5 text-sm text-body">
        We sent a confirmation link to{" "}
        <span className="font-medium text-heading">{email}</span>. Click it to
        activate your account.
      </p>
      <Link
        href="/login"
        className="mt-6 inline-flex text-sm font-semibold text-primary hover:underline"
      >
        Back to sign in
      </Link>
    </motion.div>
  ) : (
    <motion.div
      key="form"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={FADE_TRANSITION}
    >
      <h1 className="text-center vs-title text-balance text-[38px] leading-[0.98] text-heading sm:text-[44px]">
        Create your <span className="text-primary">Verlab</span> account
      </h1>
      <p className="mt-1.5 text-center text-sm text-body">
        Start building your faceless page today.
      </p>

      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={isGoogleLoading}
        className={`${AUTH_OAUTH_BUTTON_CLASSES} mt-6`}
      >
        {isGoogleLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleIcon />}
        Continue with Google
      </button>

      <div className="my-6 flex items-center gap-4">
        <div className="h-px flex-1 bg-black/10" />
        <span className="text-xs font-medium uppercase text-subtle">or</span>
        <div className="h-px flex-1 bg-black/10" />
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        <label className="sr-only" htmlFor="signup-email">
          Email address
        </label>
        <input
          id="signup-email"
          type="email"
          required
          maxLength={EMAIL_MAX}
          autoComplete="email"
          placeholder="Email address"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={AUTH_INPUT_CLASSES}
        />

        <label className="sr-only" htmlFor="signup-password">
          Password
        </label>
        <div className="relative">
          <input
            id="signup-password"
            type={showPassword ? "text" : "password"}
            required
            minLength={8}
            autoComplete="new-password"
            placeholder="Password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={`${AUTH_INPUT_CLASSES} pr-12`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="vs-tap absolute right-5 top-1/2 -translate-y-1/2 text-subtle transition-colors hover:text-heading"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        <p className="-mt-1.5 text-xs text-subtle">Must be at least 8 characters, with a letter and a number.</p>

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-danger/25 bg-danger-tint px-3.5 py-2.5 text-sm text-danger">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <TurnstileWidget onToken={turnstile.setToken} resetKey={turnstile.resetKey} />

        <button type="submit" disabled={isSubmitting} className={`${AUTH_SIGNIN_BUTTON_CLASSES} mt-1`}>
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Sign Up"}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-body">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-primary hover:underline">
          Sign in here
        </Link>
      </p>
    </motion.div>
  );

  return (
    <AnimatePresence mode="wait" initial={false}>
      {content}
    </AnimatePresence>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={null}>
      <SignupForm />
    </Suspense>
  );
}
