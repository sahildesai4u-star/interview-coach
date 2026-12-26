/**
 * The site's own address, in one place. Links in emails, page addresses for search and share cards all come from here.
 * NEXT_PUBLIC_SITE_URL (Vercel) decides it, so moving the site to another address is one setting and a new build.
 */
export const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://proveo.in").replace(/\/$/, "");
/** The same address as people read it: no https, no slash. */
export const SITE_HOST = new URL(SITE).host;

/** The interview site answers at both of these while it moves. */
export const OLD_SITE = "https://proveo.in";
export const INTERVIEW_SITE = "https://interview.proveo.in";

/**
 * Where Google and email links send a visitor back to after sign-in.
 * Supabase returns people only to addresses on its own list. The old address is on it, so a sign-in started at the new
 * address comes back through the old one, which hands it straight on (see src/middleware.ts). The one-time code in the
 * link is useless without the cookie that was set at the address where the sign-in began.
 */
export function authReturn(origin: string, next: string) {
  const via = origin === INTERVIEW_SITE;
  return `${via ? OLD_SITE : origin}/auth/callback?next=${encodeURIComponent(next)}${via ? `&${HAND_ON}=interview` : ""}`;
}
export const HAND_ON = "at";
