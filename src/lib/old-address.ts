/**
 * Interview practice lived at proveo.in until December 2026. Until Proveo's website service takes that address over,
 * this site still answers there, only to send people on to the same page at its own address.
 *
 * "Permanent" is remembered by browsers and search engines, so it is used only for names the website service doesn't use.
 * Everything else (the home page, sign-in, privacy, terms, the page list) goes on with "temporary".
 */
const PERMANENT = new Set([
  "about", "admin", "colleges", "contact", "cv", "dashboard", "employers", "gussa", "hire", "interview", "interview-questions",
  "invite", "onboarding", "pricing", "refund", "results", "share", "start", "support", "team-leader-kit", "test", "tests", "try",
  "unsubscribe", "v", "verified",
]);

/** Read at the old address itself: search engines ask each address for its own copy. */
const STAYS = new Set(["/robots.txt", "/cbb86327679e8efd31146996d19b9cb1.txt"]);

/** Where a page asked for at the old address is now, or null when it is answered there. Addresses under /api and /p never get here. */
export function moveOn(path: string, search: string): { to: string; status: 307 | 308 } | null {
  if (STAYS.has(path)) return null;
  // A sign-in that began at the old address can only be finished or ended there: the browser keeps it there.
  if (path === "/auth/callback" || path === "/auth/signout") return null;
  // Supabase drops people on the home page when it doesn't know the address they came from.
  if (path === "/" && /[?&](code|error_code)=/.test(search)) return { to: `/auth/callback${search}`, status: 307 };
  // Sent out in December with a comma stuck to the link.
  const page = path.replace(/^\/try[.,;:]+$/, "/try");
  return { to: `${page}${search}`, status: PERMANENT.has(page.split("/")[1]) ? 308 : 307 };
}
