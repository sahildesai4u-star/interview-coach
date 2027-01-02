/** One place for the settings that Sahil may want to change. The price can also be changed on the approvals page. */
/** The name on every page and in every email. One business site, one name: Proveo Studio, whether the owner builds or we do. */
export const BRAND = "Proveo Studio";
export const ROOT = (process.env.CLINICS_ROOT || "proveo.in").toLowerCase();
/** The address of this site itself: proveo.in. Every other name under it that reaches us is one business. */
export const APP_HOST = (process.env.CLINICS_APP_HOST || ROOT).toLowerCase();
/** Proveo's other site, interview practice. */
export const INTERVIEW = `https://interview.${ROOT}`;
export const SUPPORT = "support@proveo.in";
/** Proveo's own number on the WhatsApp Business app: 91 and ten digits, nothing else. Everyone can read it on proveo.in, so it is only ever
 *  the one Sahil gave for this. Empty means that no page shows a WhatsApp button for writing to Proveo. */
export const CHAT: string = "917021372313";
export const TRIAL_DAYS = 14;
/** Days a site stays up after a first failed charge. Razorpay itself tries again on the next 3 days. */
export const GRACE_DAYS = 7;
/** The monthly price, decided on 26 December 2026. A price saved on the approvals page wins over it. */
export const DEFAULT_PRICE = 999;
/**
 * GST: "none" when Proveo isn't registered (nothing is added, no GST invoice), "included" when the price already holds it, "" to say
 * nothing. Sahil, 31 December 2026: not registered. Change it on the day that changes. There is no word for "added on top", because
 * Razorpay is asked for exactly the price on the page (planFor in pay.ts).
 * BUILT_FROM: what a site that we build starts at, in rupees. Sahil, 31 December 2026: keep it private. At 0 no page names a price for it.
 */
export type GstState = "" | "none" | "included";
export const GST: GstState = "none";
export const BUILT_FROM: number = 0;

/** A test copy: practice payments, no emails, a clock that can be moved. Never true on the public site. */
export const TEST = (process.env.PLACE || process.env.VERCEL_ENV) === "preview" || (!process.env.VERCEL && process.env.NODE_ENV !== "production") || process.env.CLINICS_LOCAL_TEST === "1";

/** Where the site runs and keeps its records. Said on the privacy page, so it has to be true. */
export const ON_NETLIFY = process.env.HOST_NAME === "netlify";
/** Whether people can build a site before anyone has touched the switch on the admin's Websites tab. The switch wins once used. */
export const OPEN_FIRST = TEST || process.env.CLINICS_OPEN === "yes";
/** The host's badge covers the bottom right corner: bars of ours there keep clear of it. */
export const BADGE_ROOM = process.env.HOST_BADGE === "yes" ? "hostbadge" : undefined;
/** WhatsApp isn't set up yet: requests come by email, and no page promises more. */
export const WA_OFF = process.env.WA_OFF === "yes";
/**
 * The AI's key. Netlify fills in ANTHROPIC_API_KEY by itself when nobody has, and then every AI step would use up the hosting
 * plan's credits until all its sites stop. So there only a key under our own name counts, and it goes straight to Anthropic.
 */
export const aiKey = () => "stand-in";

/**
 * Proveo's own businesses for trying out Autopay on the public site. Only while Razorpay's test keys are in: they alone can
 * open the test checkout, have half an hour of free time instead of 14 days, and may be turned on before their address works.
 * For everyone else payments then read as not open yet, so nobody sees a success that charges nothing.
 */
const TRY = (process.env.AUTOPAY_TEST_SITES || "").split(/[\s,]+/).filter(Boolean);
export const TRY_FREE = 30 * 60_000;
export const trySite = (id: string) => (process.env.RAZORPAY_KEY_ID || "").trim().startsWith("rzp_test_") && TRY.includes(id);

export const DAY = 86_400_000;
export const addressOf = (slug: string) => `${slug}.${ROOT}`;
/** Proveo's one admin, for interviews and websites. It is part of the interview site; on a test copy it stands beside this app. */
export const ADMIN = (process.env.PLACE || process.env.VERCEL_ENV) === "production" ? `${INTERVIEW}/admin` : process.env.VERCEL ? "/admin" : "http://localhost:4020/admin";
