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
  // No other site may put Verlab in a frame (the connector's Approve button
  // and the billing page are the ones worth stealing a click on).
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75, 90],
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
};

export default nextConfig;
