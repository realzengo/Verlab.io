import { Caveat, Host_Grotesk, Inter, Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import localFont from "next/font/local";

export const europaGrotesk = localFont({
  src: "../fonts/EuropaGroteskSH-DemiBold.woff2",
  weight: "700",
  style: "normal",
  display: "swap",
  variable: "--font-europa-grotesk",
});

// Handwriting for margin notes (the Transcripts link field's annotation).
export const caveat = Caveat({
  subsets: ["latin"],
  weight: ["500"],
  display: "swap",
});

// The product's two voices: Inter for everything you read, Space Grotesk
// (bold, uppercase, see .vs-title) for section and tool titles.
export const inter = Inter({
  subsets: ["latin", "latin-ext"],
  display: "swap",
  variable: "--font-inter",
});

// The titles of the public site (see .st-title).
export const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["600"],
  display: "swap",
  variable: "--font-jakarta",
});

// The home page's voice.
export const hostGrotesk = Host_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "700"],
  display: "swap",
  variable: "--font-space-grotesk",
});
