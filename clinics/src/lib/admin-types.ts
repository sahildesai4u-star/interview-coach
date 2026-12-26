// What the website builder tells the admin. The builder makes these in clinics/src/lib/admin.ts.
export type SiteState = "building" | "review" | "changes" | "approved" | "trial" | "paid" | "grace" | "ending" | "paused" | "held" | "declined";
export type SiteRow = {
  id: string; slug: string; address: string; url: string; name: string;
  kind: string; group: string; other: string;
  owner: { name: string; role: string; email: string; phone: string; area: string };
  state: SiteState; label: string;
  /** Waiting for approval, but patients or customers already see an older version. */
  update: boolean;
  createdAt: number; submittedAt: number | null; dueAt: number | null; approvedAt: number | null; openedAt: number | null; trialEndsAt: number | null; paidUntil: number | null;
  autopay: "on" | "off" | "failed" | "stopping"; priceInr: number; charges: { at: number; inr: number; id: string }[];
  ai: { steps: number; micro: number };
  wa: { state: "on" | "waiting" | "off"; number: string; sent: number };
  asked: { at: number; text: string } | null;
  mails: { sent: number; failed: number; last: number | null };
  now: number;
};
export type Mail = { site: string; name: string; at: number; to: string; subject: string; went: "sent" | "failed" | "test" };
export type Interest = { id: string; at: number; name: string; business: string; kind: string; group: string; other: string; area: string; phone: string; email: string; words: string; status: "new" | "contacted" | "joined" | "closed"; note: string };
export type Kind = { id: string; group: string; label: string; on: boolean; designs: number };
export type Overview = {
  now: number; sites: SiteRow[]; interest: Interest[]; kinds: Kind[]; mails: Mail[];
  settings: { priceInr: number; priceSet: boolean; accepting: boolean; trialDays: number; approvalDays: number; holidays: { day: string; name: string }[] };
  ai: { day: string; micro: number; cap: number; steps: number; days: { day: string; micro: number; steps: number }[] };
  health: { pay: "off" | "practice" | "test" | "live"; mail: "on" | "off" | "test"; whatsapp: "on" | "off" | "practice"; storage: boolean; maps: boolean; google: boolean; ai: boolean };
  test: boolean;
};
export type SiteFull = SiteRow & {
  draftUrl: string; stamp: string; held: boolean; note: string; secondOn: boolean; ready: boolean;
  facts: { label: string; value: string; warn?: boolean }[];
  checks: string[]; diff: { what: string; was: string; now: string }[] | null; must: string[];
  talk: { at: number; from: "them" | "proveo"; text: string }[];
  log: { at: number; what: string; by?: string }[]; emails: Mail[];
};
