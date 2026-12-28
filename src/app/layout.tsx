import type { Metadata, Viewport } from "next";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { PostHogPageView } from "@/components/analytics/PostHogPageView";
import { IdentifyUser } from "@/components/analytics/IdentifyUser";
import { PowerWatch } from "@/components/PowerWatch";
import { POWER_INIT_SCRIPT } from "@/lib/client/power";
import { SIGNED_IN_INIT_SCRIPT } from "@/lib/signed-in-hint";
import { inter, jakarta, spaceGrotesk } from "@/lib/fonts";
import "./globals.css";

// Mirrors isThemedRoute() in ThemeProvider.tsx -- keep the two in sync.
// Can't import UNTHEMED_APP_HOST_PREFIXES here since this runs as an
// inline <script>, not a module, so the list is duplicated below.
const THEME_INIT_SCRIPT = `
(function () {
  try {
    var path = window.location.pathname;
    var unthemed = ["/login","/signup","/checkout","/pay","/oauth","/auth","/api","/legal","/contact","/pricing","/affiliates","/script-bending","/blog","/dev-preview-script-modal","/.well-known"];
    var host = window.location.hostname;
    var isAppRoute = path.indexOf("/app") === 0 || path.indexOf("/admin") === 0 ||
      ((host === "app.verlab.io" || host === "app.localhost") && !unthemed.some(function (p) { return path === p || path.indexOf(p + "/") === 0; }));
    // The marketing site, login and signup are always light; the app is light until dark is chosen.
    if (!isAppRoute) return;
    var stored = localStorage.getItem("verlab-theme");
    var dark = stored === "dark" || (stored === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", dark);
  } catch (e) {}
})();
`;

const title = "Verlab AI";
const description =
  "Verlab finds the faceless niches blowing up on TikTok, reverse-engineers why they work, and bends them into a repeatable system for your channel.";

export const metadata: Metadata = {
  metadataBase: new URL("https://verlab.io"),
  title,
  description,
  openGraph: {
    title,
    description,
    url: "https://verlab.io",
    siteName: title,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

// interactiveWidget: "resizes-content" makes mobile browsers actually shrink
// the layout viewport when the on-screen keyboard opens (and restore it on
// close), instead of the newer "overlays-content" default -- which leaves
// dvh-based fixed panels (like ScriptEditorModal's chat input) stranded mid-
// screen with dead space below once the keyboard dismisses.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`h-full antialiased ${inter.variable} ${spaceGrotesk.variable} ${jakarta.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script id="theme-init" dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <script id="signed-in-init" dangerouslySetInnerHTML={{ __html: SIGNED_IN_INIT_SCRIPT }} />
        <script id="power-init" dangerouslySetInnerHTML={{ __html: POWER_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">
        <PostHogPageView />
        <IdentifyUser />
        <PowerWatch />
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
