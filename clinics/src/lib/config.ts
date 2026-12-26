/** One place for the settings that Sahil may want to change. The price can also be changed on the approvals page. */
/** A working name: change it here and it changes on every page and in every email. */
export const BRAND = "Proveo Sites";
export const ROOT = (process.env.CLINICS_ROOT || "proveo.in").toLowerCase();
/** The address of this site itself: proveo.in. Every other name under it that reaches us is one business. */
export const APP_HOST = (process.env.CLINICS_APP_HOST || ROOT).toLowerCase();
/** Proveo's two neighbours: interview practice, and websites built by hand for bigger jobs. */
export const INTERVIEW = `https://interview.${ROOT}`, STUDIO = `https://studio.${ROOT}`;
export const SUPPORT = "support@proveo.in";
export const TRIAL_DAYS = 14;
/** Days a site stays up after a first failed charge. Razorpay itself tries again on the next 3 days. */
export const GRACE_DAYS = 7;
/** The monthly price, decided on 26 December 2026. A price saved on the approvals page wins over it. */
export const DEFAULT_PRICE = 999;

/** A test copy: practice payments, no emails, a clock that can be moved. Never true on the public site. */
export const TEST = process.env.VERCEL_ENV === "preview" || (!process.env.VERCEL && process.env.NODE_ENV !== "production") || process.env.CLINICS_LOCAL_TEST === "1";

export const DAY = 86_400_000;
export const addressOf = (slug: string) => `${slug}.${ROOT}`;
/** Proveo's one admin, for interviews and websites. It is part of the interview site; on a test copy it stands beside this app. */
export const ADMIN = process.env.VERCEL_ENV === "production" ? `${INTERVIEW}/admin` : process.env.VERCEL ? "/admin" : "http://localhost:4020/admin";
