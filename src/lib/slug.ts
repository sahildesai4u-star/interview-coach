import { HAND } from "./hand-names.ts";
// On its own, because the front pages need it while someone types, and nothing else of the rules.
/** Names that Proveo, its mail and its other sites use or may use, and names that would mislead a patient. */
const RESERVED = new Set(
  "www mail email smtp imap pop webmail autodiscover autoconfig cpanel ftp ns ns1 ns2 mx dns api app apps admin administrator root desk login signin signup account accounts auth oauth sso billing pay payment payments razorpay autopay checkout support help status docs blog news static assets cdn img images media files studio interview interviews websites website boards partner partners feedback notify notifications whatsapp clinics clinic hospital hospitals doctor doctors health careers jobs test tests testing demo dev staging preview sandbox proveo interviewly employers team teams kit gussa security abuse postmaster hostmaster webmaster info contact about legal terms privacy brevo sendinblue brand em links track click go get my me home web site sites shop store".split(" "),
);
const FAMOUS = /proveo|apollo|fortis|aiims|medanta|lilavati|kokilaben|practo|razorpay|phonepe|paytm|whatsapp|(^|-)(manipal|hinduja|jaslok|wockhardt|pharmeasy|1mg|ayushman|abha|govt|government|nmc|mmc|municipal|nmmc|bmc|police|bank|gpay|upi|google|facebook|instagram|amazon|login|verify|secure|kyc|otp|refund)(-|$)/;

/** Whether a name would pass for a bank, a hospital chain, Proveo itself or another big organisation. */
export const famous = (label: string) => FAMOUS.test(label);

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ").replace(/\bdr\.?\s+/g, "dr ").replace(/['’.]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 32).replace(/-+$/, "");

/** Why an address can't be used, or null. */
export function slugProblem(slug: string): string | null {
  if (slug.length < 4) return "Use at least 4 letters or numbers.";
  if (slug.length > 32) return "Keep it to 32 letters or fewer.";
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return "Use small letters, numbers and single hyphens.";
  if (/^\d+$/.test(slug)) return "Add a few letters.";
  if (RESERVED.has(slug) || HAND.includes(slug)) return "Proveo keeps this one for itself. Try adding your area.";
  if (FAMOUS.test(slug)) return "This could be mistaken for another organisation. Try your own name with your area.";
  return null;
}
