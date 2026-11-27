import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dev only (ignored by `next build`/`next start`): lets pages opened through
  // a cloudflared quick tunnel, as used for Paddle Sandbox webhooks and /pay
  // links, load their dev chunks. Without it `next dev` answers those chunk
  // requests with 403 and the page never hydrates.
  allowedDevOrigins: ["*.trycloudflare.com"],
  // The video downloader was removed (2026-11-26): old /downloads links land
  // on the dashboard home instead of a 404.
  async redirects() {
    return [
      { source: "/downloads", destination: "/", permanent: true },
      { source: "/app/downloads", destination: "/", permanent: true },
    ];
  },
  images: {
    formats: ["image/avif", "image/webp"],
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
};

export default nextConfig;
