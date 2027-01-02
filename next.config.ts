import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import type { NextConfig } from "next";
import { movedPasses, movedRedirects } from "./src/lib/moved";

// Clinic pages hold no code written by a clinic or by AI, only their words, so one strict policy fits all of them.
// Razorpay's checkout is needed on the plan page alone.
const base = (extra: { script?: string; connect?: string; frame?: string; ancestors: string }) =>
  [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}${extra.script || ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src 'self'${extra.connect || ""}`,
    `frame-src 'self'${extra.frame || ""}`,
    `frame-ancestors 'self'`,
    "base-uri 'self'",
    "object-src 'none'",
    "form-action 'self'",
  ].join("; ");
const common = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
];
const quiet = { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" };

const PLACE = process.env.PLACE || "";
/** The public site before WhatsApp is set up: the front then says that requests come by email. Known while building, so that every page agrees. */
const WA_OFF = (PLACE || process.env.VERCEL_ENV) === "production" && !(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID && process.env.WHATSAPP_APP_SECRET) ? "yes" : "";

const config: NextConfig = {
  outputFileTracingRoot: process.cwd(),
  poweredByHeader: false,
  experimental: { globalNotFound: true }, // app/global-not-found.tsx, because there is more than one root layout
  // The front pages' script gets a new address whenever it changes, so browsers may keep each version for a year.
  // Fixed while building (netlify.toml sets them), because a host may not repeat its settings when a page is asked for.
  env: { MOTION_V: createHash("sha256").update(readFileSync("public/front/motion.js")).digest("hex").slice(0, 10), PLACE, HOST_NAME: process.env.HOST_NAME || "", WA_OFF,
    // Netlify's free plan puts its badge in the bottom right corner of every page, so our own buttons there leave it room.
    // On a paid plan the badge goes: then set HOST_BADGE to "off" in netlify.toml.
    CLINICS_OPEN: process.env.CLINICS_OPEN || "",
    AUTOPAY_TEST_SITES: process.env.AUTOPAY_TEST_SITES || "",
    CLINICS_REAL_PAYMENTS: process.env.CLINICS_REAL_PAYMENTS || "",
    HOST_BADGE: process.env.HOST_NAME === "netlify" && process.env.HOST_BADGE !== "off" ? "yes" : "" },
  // proveo.in was the interview site's address: see src/lib/moved.ts.
  async redirects() { return [...movedRedirects(), { source: "/navi-mumbai", destination: "/get-found-on-google", permanent: true }]; }, // The guide's old address, until January 2027.
  async rewrites() { return { beforeFiles: movedPasses(), afterFiles: [], fallback: [] }; },
  async headers() {
    return [
      // The host's own address shows the same pages as proveo.in. Search engines should only ever know the real one.
      { source: "/:path*", has: [{ type: "host", value: ".*\\.netlify\\.app" }], headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      // Not on /p/: those pages come from the interview site with headers of their own.
      { source: "/((?!c/|p/).*)", headers: [...common, quiet, { key: "Content-Security-Policy", value: base({ ancestors: "'self'" }) }] },
      { source: "/front/:kind(motion\\.js|fonts/.*)", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/front/img/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=86400" }] },
      // The enquiry form writes to the interview site, which keeps enquiries beside Proveo's admin.
      { source: "/enquire", headers: [{ key: "Content-Security-Policy", value: base({ connect: " https://interview.proveo.in", ancestors: "'self'" }) }] },
      // Proveo's admin, at the interview site's address, shows a site beside its approval buttons.
      { source: "/draft/:path*", headers: [{ key: "Content-Security-Policy", value: base({ ancestors: "'self' https://interview.proveo.in" }) }] },
      {
        source: "/c/:path*",
        headers: [
          ...common,
          { key: "Permissions-Policy", value: 'camera=(), microphone=(), geolocation=(), payment=(self "https://checkout.razorpay.com" "https://api.razorpay.com")' },
          {
            key: "Content-Security-Policy",
            value: base({ script: " https://checkout.razorpay.com", connect: " https://api.razorpay.com https://lumberjack.razorpay.com", frame: " https://api.razorpay.com https://checkout.razorpay.com", ancestors: "'none'" }),
          },
        ],
      },
    ];
  },
};
export default config;
