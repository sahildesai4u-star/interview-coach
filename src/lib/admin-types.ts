// What the website builder tells the admin. The builder makes these in clinics/src/lib/admin.ts, and the admin reads them in src/lib/websites.ts.
export type SiteState = "building" | "review" | "changes" | "ready" | "trial" | "paid" | "grace" | "ending" | "paused" | "held" | "declined";
/** A business's own domain: `todo` waits for its owner, `ours` waits for Proveo to add it at the host, `down` used to open and doesn't. */
export type SiteDomain = { name: string; state: "todo" | "ours" | "on" | "down"; since: number; checkedAt: number | null; root: boolean; lines: { ok: boolean; say: string }[] };
export type SiteRow = {
  id: string; slug: string; address: string;
  /** Where to open it: a path on a test copy, a full address on the real site. Empty when nobody can see it. */
  url: string; name: string;
  /** What they run: the kind's short name, its label, the finer kind they picked, and their own words when it was none of ours. */
  trade: string; group: string; kind: string; other: string;
  design: { name: string; a: string; b: string };
  owner: { name: string; role: string; email: string; phone: string; area: string };
  state: SiteState; label: string; open: boolean;
  /** Waiting for approval, but visitors already see an older version. */
  update: boolean; waiting: boolean;
  /** Asked for a change, and the owner hasn't sent it again. A site that is open stays open meanwhile. */
  back: boolean;
  createdAt: number; submittedAt: number | null; dueAt: number | null; approvedAt: number | null; openedAt: number | null; trialEndsAt: number | null; paidUntil: number | null; nextCharge: number | null;
  autopay: "on" | "off" | "failed" | "stopping"; priceInr: number; charges: { at: number; inr: number; id: string }[];
  ai: { steps: number; micro: number };
  wa: { state: "on" | "waiting" | "off"; number: string; askedAt: number | null; failedAt: number | null };
  /** The last thing they wrote that nobody at Proveo has answered. */
  asked: { at: number; text: string } | null;
  mails: { sent: number; failed: number; last: number | null };
  sample: boolean;
  domain?: SiteDomain | null;
  /** The site's own clock. It differs from the real one only on a test copy. */
  now: number;
};
export type Mail = { site: string; name: string; at: number; to: "owner" | "proveo"; subject: string; went: "sent" | "failed" | "test" };
export type Interest = { id: string; at: number; name: string; business: string; trade: string; group: string; other: string; area: string; phone: string; email: string; when: "now" | "months" | "look"; words: string; status: "new" | "contacted" | "joined" | "closed"; note: string; site: string };
export type Trade = { id: string; label: string; on: boolean; designs: number; kinds: string[]; asks: string; checks: string[] };
export type Overview = {
  now: number; sites: SiteRow[]; interest: Interest[]; trades: Trade[]; mails: Mail[];
  settings: { priceInr: number; priceSet: boolean; accepting: boolean; trialDays: number; approvalDays: number; graceDays: number; holidays: { day: string; name: string; ours: boolean }[] };
  ai: { cap: number; days: { day: string; micro: number; steps: number }[] };
  health: { pay: "off" | "practice" | "test" | "live"; mail: "on" | "off" | "test"; whatsapp: "on" | "off" | "practice"; storage: boolean; maps: "on" | "off" | "practice"; google: "on" | "off" | "practice"; ai: boolean };
  test: boolean;
  /** How many names the host holds for us, counted from our records, and how many it advises at most. */
  names?: { used: number; most: number };
};
export type SiteFull = SiteRow & {
  /** Opens the unpublished version without a sign-in, for half an hour. */
  look: string; stamp: string; held: boolean; note: string; secondOn: boolean; ready: boolean; approved: boolean;
  facts: { label: string; value: string; warn?: string }[];
  checks: string[]; diff: { what: string; was: string; now: string }[] | null; must: string[];
  /** `by` is the person at Proveo, for the admin's eyes only. */
  talk: { at: number; from: "them" | "proveo"; text: string; by?: string }[];
  log: { at: number; what: string; by?: string }[]; emails: Mail[];
  requests: { total: number; week: number; waiting: number };
  bank: string;
};
