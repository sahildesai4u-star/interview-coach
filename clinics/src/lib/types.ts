export type Lang = "en" | "mr" | "hi";
export const LANGS: Lang[] = ["en", "mr", "hi"];
export type Tri = Record<Lang, string>;
export const WORLDS = ["rangoli", "mor", "mela", "warli", "diya", "barsaat", "neem", "kites", "lotus", "mogra", "sealink", "jaali"] as const;
export type WorldId = (typeof WORLDS)[number];
export const ICONS = ["stethoscope", "child", "tooth", "heart", "bone", "eye", "skin", "syringe", "flask", "scan", "lungs", "mother", "ear", "pill", "bandage", "mind", "bed", "drop"] as const;
export type IconId = (typeof ICONS)[number];
/** Opening and closing time, "09:30" to "13:00". */
export type Slot = [string, string];

/** The parts of the page a clinic can put in its own order. The opening and the footer always stay where they are. */
export const SECTIONS = ["timings", "services", "rates", "doctors", "photos", "good", "faq", "find"] as const;
export type SectionId = (typeof SECTIONS)[number];
/** Parts that must stay on every site: who the doctor is, and how to reach the clinic. */
export const ALWAYS: SectionId[] = ["doctors", "find"];
export const LETTERS = ["", "eczar", "baloo", "rozha", "gotu", "khand", "palanquin", "kalam", "modak", "tillana", "yatra"] as const;
export type LetterId = (typeof LETTERS)[number];
export const PAINTS = ["", "peepal", "indigo", "jamun", "sindoor", "sea", "coffee", "haldi", "slate"] as const;
export type PaintId = (typeof PAINTS)[number];
export const MOTIONS = ["lively", "calm", "still"] as const;
export const OPENINGS = ["side", "middle", "photo"] as const;
export const FIRSTS = ["ask", "call", "whatsapp"] as const;
export const PAYS = ["cash", "upi", "card", "netbank", "cashless"] as const;
export type PayId = (typeof PAYS)[number];
export const GOOD = ["parking", "lift", "ground", "wheelchair", "waiting", "water", "toilet", "ladydoctor", "medicine", "lab", "xray", "ambulance", "allday", "babyroom"] as const;
export type GoodId = (typeof GOOD)[number];
export const SPOKEN = ["mr", "hi", "en", "gu", "ur", "kn", "ta", "te", "ml", "bn", "pa", "kok", "sd"] as const;
export type SpokenId = (typeof SPOKEN)[number];
export type Shot = { id: string; file: string; caption: Tri };
export type Faq = { id: string; q: Tri; a: Tri };

export type Service = { id: string; icon: IconId; title: Tri; line: Tri };
export type Doctor = { id: string; name: Tri; role: Tri; quals: string; reg: string; council: string; photo: string };
/** `check` means a person still has to compare this row with the clinic's own list. */
export type Rate = { id: string; name: Tri; price: number | null; from?: boolean; check?: boolean };

export type Site = {
  name: Tri;
  kind: Tri;
  tagline: Tri;
  intro: Tri;
  world: WorldId;
  tone: 0 | 1;
  services: Service[];
  doctors: Doctor[];
  rates: Rate[];
  ratesOn: string;
  /** 0 is Sunday. An empty list means closed. */
  hours: Slot[][];
  notice: Tri;
  phone: string;
  whatsapp: string;
  address: Tri;
  landmark: Tri;
  map: string;
  clinicReg: string;
  /** Visitors can ask for a time. */
  ask: boolean;
  /** The one big photo, used in the opening and beside the address. */
  photo: string;
  logo: string;
  photos: Shot[];
  // How the site looks. None of these needs a new approval.
  letters: LetterId;
  paint: PaintId;
  corners: "soft" | "square";
  motion: (typeof MOTIONS)[number];
  opening: (typeof OPENINGS)[number];
  /** Day design by day and evening design by evening. */
  clock: boolean;
  first: (typeof FIRSTS)[number];
  langs: Lang[];
  order: SectionId[];
  hidden: SectionId[];
  // Plain facts picked from fixed lists, so they are right in all three languages and can't turn into praise.
  pays: PayId[];
  good: GoodId[];
  spoken: SpokenId[];
  faq: Faq[];
  /** The clinic's page on Google, where its reviews are. The site links to it and never copies a review. */
  reviews: string;
  links: { instagram: string; facebook: string; youtube: string };
};

export type SubStatus = "none" | "created" | "authenticated" | "active" | "pending" | "halted" | "cancelled" | "completed" | "paused";
export type Bill = {
  provider: "" | "razorpay" | "practice";
  sub: string;
  status: SubStatus;
  priceInr: number;
  /** When the first charge is due. */
  startAt: number | null;
  /** The site is paid for until here. */
  paidUntil: number | null;
  /** First failed charge of the present month, if any. */
  failedAt: number | null;
  /** The clinic asked to stop at the end of the paid month. */
  stopping?: boolean;
  charges: { at: number; inr: number; id: string }[];
};

export type Status = "building" | "review" | "changes" | "approved" | "declined";
export type Clinic = {
  id: string;
  slug: string;
  email: string;
  createdAt: number;
  apply: { clinic: string; doctor: string; kind: string; area: string; phone: string; role: string };
  status: Status;
  /** Switched off by Proveo, whatever the plan says. */
  held: boolean;
  draft: Site;
  live: Site | null;
  submittedAt: number | null;
  approvedAt: number | null;
  reviewNote: string;
  trialEndsAt: number | null;
  bill: Bill;
  ai: { steps: number; day: string; today: number; micro: number };
  /** Reminders already sent, so none goes twice. */
  sent: Record<string, number>;
  log: { at: number; what: string }[];
  /** What the clinic and Proveo wrote to each other about this site. */
  talk: { at: number; from: "clinic" | "proveo"; text: string }[];
  /** Google's own number for this place. The only thing from Google Maps that may be kept. */
  place: string;
  wa: WaSetup;
  /** Test copies only: emails that would have gone out, and how far the clock was moved. */
  outbox: { at: number; to: string; letter: Letter; went: "test" | "sent" | "failed" }[];
  shift: number;
  demo?: boolean;
};

/** Where a clinic wants its requests on WhatsApp. Nothing goes to a number until someone holding that phone has said yes on it. */
export type WaSetup = { number: string; on: boolean; lang: Lang; askedAt: number | null; yesAt: number | null; failedAt: number | null };

export type Answer = "none" | "confirmed" | "offered" | "calling" | "declined" | "off";
export type Enquiry = {
  id: string; at: number; name: string; phone: string; day: string; time: string; done: boolean;
  /** The patient chose to get the answer on WhatsApp, and in which language. */
  wa?: boolean; lang?: Lang; answer?: Answer;
  /** The other time the clinic offered. */
  offer?: { day: string; time: string } | null;
  /** The clinic pressed "Another time" and is about to pick one. */
  picking?: boolean; answeredAt?: number | null; told?: "whatsapp" | "failed" | null;
};

/** One email, as facts and words. lib/letters.ts turns it into the finished message. */
export type Letter = {
  to: "clinic" | "proveo"; subject: string; preview: string; heading: string; paras: string[]; quote?: { by: string; text: string };
  rows?: [string, string][]; button?: { label: string; path: string }; step?: 1 | 2 | 3 | 4; tone: "good" | "wait" | "stop" | "plain"; clinic: string; address: string; ref: string;
};
