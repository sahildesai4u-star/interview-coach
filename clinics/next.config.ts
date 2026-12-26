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
    `frame-ancestors ${extra.ancestors}`,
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

const config: NextConfig = {
  outputFileTracingRoot: process.cwd(),
  poweredByHeader: false,
  // proveo.in was the interview site's address: see src/lib/moved.ts.
  async redirects() { return movedRedirects(); },
  async rewrites() { return { beforeFiles: movedPasses(), afterFiles: [], fallback: [] }; },
  async headers() {
    return [
      // Not on /p/: those pages come from the interview site with headers of their own.
      { source: "/((?!c/|p/).*)", headers: [...common, quiet, { key: "Content-Security-Policy", value: base({ ancestors: "'self'" }) }] },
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
