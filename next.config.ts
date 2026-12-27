import type { NextConfig } from "next";
import { PRACTICE } from "./src/lib/practice/flag";

// Security headers for every page and API response.
// The enforced Content-Security-Policy blocks clickjacking, plugin content, <base> hijacking and
// off-site form posts. Script, style and connection rules are sent as Report-Only first (browsers
// log violations in the console without blocking), so Razorpay, Supabase and the video
// interview's face tracking can be checked before those rules are enforced.
// A practice copy frames its own pages at a phone's width, to check them. The real site is never framed.
const framed = PRACTICE ? "frame-ancestors 'self'" : "frame-ancestors 'none'";
const enforcedCsp = [
  framed,
  "base-uri 'self'",
  "object-src 'none'",
  "form-action 'self'",
  "upgrade-insecure-requests",
].join("; ");

const reportOnlyCsp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://checkout.razorpay.com https://connect.facebook.net https://www.googletagmanager.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.razorpay.com https://lumberjack.razorpay.com https://storage.googleapis.com https://www.facebook.com https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://*.g.doubleclick.net https://www.google.com",
  // proveo.in: the admin shows a business's site beside its approval buttons.
  "frame-src 'self' https://proveo.in https://api.razorpay.com https://checkout.razorpay.com https://www.googletagmanager.com https://td.doubleclick.net",
  framed,
  "base-uri 'self'",
  "object-src 'none'",
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: PRACTICE ? "SAMEORIGIN" : "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Camera and microphone are needed for audio/video interviews and the English test, on our own pages only.
  { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=(), payment=(self \"https://checkout.razorpay.com\" \"https://api.razorpay.com\"), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "Content-Security-Policy", value: enforcedCsp },
  { key: "Content-Security-Policy-Report-Only", value: reportOnlyCsp },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // On the shared test site the website builder's files live under the same address, so this app's files get a prefix there.
  ...(process.env.VERCEL_GIT_COMMIT_REF === "clinic-sites-preview" ? { assetPrefix: "/_iv" } : {}),
  // The Gussa Test's voice: a native module and its model files, needed only by its own function.
  serverExternalPackages: ["sherpa-onnx-node"],
  outputFileTracingIncludes: { "/api/gussa": ["./.voice/**/*", "./node_modules/sherpa-onnx-linux-x64/**/*"], "/p/**": ["./unlisted/**"] },
  // Send each page's title, description and address in the first part of the page for every visitor, not only for the
  // crawlers Next.js knows by name. Search and AI crawlers that don't run scripts miss them otherwise.
  htmlLimitedBots: /.*/,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // Studio's enquiries moved to the admin's Websites tab.
  async redirects() {
    return [{ source: "/admin/enquiries", destination: "/admin/websites/enquiries", permanent: false }];
  },
  // Clean addresses for the employer pages. The old ?for=employers ones are redirected to these in src/middleware.ts.
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/hire", destination: "/?for=employers" },
        { source: "/hire/pricing", destination: "/pricing?for=employers" },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
};

export default nextConfig;
