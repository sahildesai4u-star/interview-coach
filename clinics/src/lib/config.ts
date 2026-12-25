/** One place for the settings that Sahil may want to change. The price can also be changed on the approvals page. */
export const BRAND = "Proveo Clinics";
export const ROOT = (process.env.CLINICS_ROOT || "proveo.in").toLowerCase();
/** The address of this site itself. Every other name under ROOT that reaches us is a clinic. */
export const APP_HOST = (process.env.CLINICS_APP_HOST || `clinics.${ROOT}`).toLowerCase();
export const SUPPORT = "support@proveo.in";
export const TRIAL_DAYS = 14;
/** Days a site stays up after a first failed charge. Razorpay itself tries again on the next 3 days. */
export const GRACE_DAYS = 7;
/** Suggested price only, until Sahil sets one. */
export const DEFAULT_PRICE = 999;

/** A test copy: practice payments, no emails, a clock that can be moved. Never true on the public site. */
export const TEST = process.env.VERCEL_ENV === "preview" || (!process.env.VERCEL && process.env.NODE_ENV !== "production") || process.env.CLINICS_LOCAL_TEST === "1";

export const DAY = 86_400_000;
/** The host names test copies use for a clinic's own address, for example sunrise-clinic-proveo.vercel.app. */
export const TEST_SUFFIX = "-proveo.vercel.app";
export const addressOf = (slug: string) => `${slug}.${ROOT}`;
