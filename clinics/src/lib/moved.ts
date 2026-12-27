// Interview practice lived at proveo.in until this site took that address over. It is now at interview.proveo.in.
// Links people already have (emails, shared scores, certificates, Google results) must still lead to the same page there,
// and the services that call the interview site at its old address must still get an answer.
//
// A page of this site may not use a name from PAGES: the old link would win. tests/moved.test.ts checks that.
// To take a name over for this site, delete it from PAGES.

export const INTERVIEWS = "https://interview.proveo.in";

/** First part of every interview page's address, except the ones this site has too: /, /login, /privacy and /terms. */
export const PAGES = [
  "about", "admin", "auth", "colleges", "contact", "cv", "dashboard", "employers", "gussa", "hire", "interview",
  "interview-questions", "invite", "onboarding", "pricing", "refund", "results", "second-step", "share", "start", "support",
  "team-leader-kit", "test", "tests", "try", "unsubscribe", "v", "verified", "proveo-logo.png",
];

/**
 * Answered from here instead of redirected, because the caller doesn't follow redirects or shouldn't see a new address:
 * payment and incoming-mail notices, the Studio form, pages still open in a browser when the address changed over,
 * and pages that were sent to people as private links.
 */
export const PASSED = [
  ...["account", "assessments", "attribution", "cv", "employer-requests", "employers", "gussa", "inbound", "interview", "invite", "kit",
    "payments", "profile", "share-card", "studio-enquiry", "support", "track", "try", "unsubscribe", "webhooks"].map((name) => `api/${name}`),
  "p",
];
/** Shows Bing that notices about the old addresses come from the site itself. */
const NOTICE_KEY = "cbb86327679e8efd31146996d19b9cb1.txt";

type Has = { type: "host"; value: string } | { type: "query"; key: string; value?: string };
/** Only on proveo.in and the live host's own address, where the same rules can be tried. A customer's own site, at another name under proveo.in, is never touched. */
const here = (): Has[] => (process.env.PLACE || process.env.VERCEL_ENV) === "production" ? [{ type: "host", value: "(?:proveo\\.in|proveo-in\\.netlify\\.app)" }] : [];
const query = (key: string, value?: string): Has => ({ type: "query", key, ...(value ? { value } : {}) });
const go = (source: string, to: string, ...when: Has[]) => ({ source, destination: `${INTERVIEWS}${to}`, permanent: true, has: [...here(), ...when] });

/** Whatever follows the ? is kept by Next.js, and whatever follows the # by the browser. */
export const movedRedirects = () => [
  // The home page and /login are this site's now, but these forms of them only ever came from the interview site.
  go("/", "/hire", query("for", "employers")),
  go("/", "/", query("utm_campaign", "score_card")),
  go("/", "/auth/callback", query("code")),
  go("/", "/auth/callback", query("error_code")),
  go("/login", "/login", query("next", "/(?:admin|cv|dashboard|employers|interview|invite|onboarding|results|support|team-leader-kit|test|tests|verified)(?:[/?#].*)?")),
  go("/login", "/login", query("signup")),
  // Sent out in December with a comma stuck to the link.
  go("/try:tail([.,;:]+)", "/try"),
  ...PAGES.map((name) => go(`/${name}/:path*`, `/${name}/:path*`)),
].map(({ has, ...rule }) => (has.length ? { ...rule, has } : rule));

export const movedPasses = () =>
  [...PASSED.map((name) => `/${name}/:path*`), `/${NOTICE_KEY}`].map((source) => ({ source, destination: `${INTERVIEWS}${source}`, ...(here().length ? { has: here() } : {}) }));
