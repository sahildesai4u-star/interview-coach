import type { Frame, Light, Place } from "../rich/kit.ts";
import type { FamilyId } from "../rich/colours.ts";
import type { OwnDomain } from "./domain-rules.ts";
export type Lang = "en" | "mr" | "hi";
export const LANGS: Lang[] = ["en", "mr", "hi"];
export type Tri = Record<Lang, string>;
/** The kinds of business. What each one shows, asks and may say is in lib/trades.ts. */
export const TRADES = ["clinic", "salon", "classes", "food", "gym", "shop", "home", "other"] as const;
export type TradeId = (typeof TRADES)[number];
export const WORLDS = ["rangoli", "mor", "mela", "warli", "diya", "barsaat", "neem", "kites", "lotus", "mogra", "sealink", "jaali", "aaina", "mehendi", "phala", "library", "chai", "bakery", "surya", "akhada", "bazaar", "saree", "gali", "toolbox"] as const;
export type WorldId = (typeof WORLDS)[number];
export const ICONS = ["stethoscope", "child", "tooth", "heart", "bone", "eye", "skin", "syringe", "flask", "scan", "lungs", "mother", "ear", "pill", "bandage", "mind", "bed", "drop", "scissors", "comb", "nails", "brush", "flower", "towel", "book", "pencil", "sums", "globe", "music", "laptop", "cup", "plate", "cake", "leaf", "pot", "dumbbell", "pose", "run", "clock", "bag", "shirt", "gift", "ring", "shoe", "wrench", "plug", "tap", "roller", "broom", "snow", "truck", "star"] as const;
export type IconId = (typeof ICONS)[number];
/** Opening and closing time, "09:30" to "13:00". */
export type Slot = [string, string];

/** The parts of the page a clinic can put in its own order. The opening and the footer always stay where they are. */
export const SECTIONS = ["offers", "timings", "batches", "services", "rates", "areas", "doctors", "photos", "praise", "good", "faq", "finder", "plan", "find"] as const;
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
export const GOOD = ["parking", "lift", "ground", "wheelchair", "waiting", "water", "toilet", "ladydoctor", "medicine", "lab", "xray", "ambulance", "allday", "babyroom", "ac", "wifi", "womenonly", "womenstaff", "kids", "trial", "online", "atyours", "delivery", "takeaway", "outdoor", "jain", "eggless", "vegonly", "bulk", "changing", "shower", "locker", "mats", "exchange", "alter", "gstbill", "warranty", "tools", "sameday", "small", "fewer"] as const;
export type GoodId = (typeof GOOD)[number];
export const SPOKEN = ["mr", "hi", "en", "gu", "ur", "kn", "ta", "te", "ml", "bn", "pa", "kok", "sd"] as const;
export type SpokenId = (typeof SPOKEN)[number];
export type Shot = { id: string; file: string; caption: Tri };
export type Faq = { id: string; q: Tri; a: Tri };

export type Service = { id: string; icon: IconId; title: Tri; line: Tri };
export type Doctor = { id: string; name: Tri; role: Tri; quals: string; reg: string; council: string; photo: string };
/** `check` means a person still has to compare this row with the clinic's own list. */
export type Rate = {
  id: string; name: Tri; price: number | null; from?: boolean; check?: boolean;
  /** Not used by clinics: the heading it stands under, a line about it, how long it takes, its food mark, a photo, and "not today". */
  group?: Tri; line?: Tri; mins?: number; mark?: "veg" | "nonveg" | "egg"; photo?: string; out?: boolean;
  /** One price for each step of the site's own scale: hair length, size of cake, size of home. */
  at?: (number | null)[];
};
/** One batch of a class: its days, hours and fee. */
export type Batch = { id: string; name: Tri; who: Tri; days: number[]; from: string; to: string; fee: number | null; per: (typeof PERS)[number]; check?: boolean; full?: boolean };
export const PERS = ["month", "course", "class", "year"] as const;
/** An offer always has a last day, and leaves the page by itself after it. */
export type Offer = { id: string; text: Tri; till: string };
/** A customer's own words, typed in by the business. AI never writes one. */
export type Praise = { id: string; by: string; text: string; when: string; ok: boolean };

export const IDEA_IDS = ["hair", "hand", "mirror", "kites", "pour", "rep", "shutter", "house", "tree", "road", "rain"] as const;
export type IdeaId = (typeof IDEA_IDS)[number];
export const SHAPES = ["round", "leaf", "square", "arch"] as const;
export const DRESSES = ["fields", "paper", "bold"] as const;
/** How a page is drawn. Every value is one word from a fixed list, so nothing in it can break a page or carry code. */
export type Rich = { idea: IdeaId; cast: string; place: Place; light: Light; family: FamilyId; frame: Frame; shape: (typeof SHAPES)[number]; dress: (typeof DRESSES)[number]; seed: number };
/** The one question that changes many prices, like "How long is your hair?", with its answers from small to large. */
export type Sizes = { ask: Tri; steps: Tri[] };
/** "What are you here for?" Each way leads to things that are already on the site's own lists. `room` is used where the page shows a house. */
export type Way = { id: string; text: Tri; note: Tri; picks: string[]; room: string };
/** Steps counted back from a day the visitor picks, like a wedding or an exam. Only what the owner said. */
export type Plan = { title: Tri; what: Tri; steps: { id: string; text: Tri; before: number }[] };
export type HeadId = SectionId | "open";
export type Head = { h: Tri; p: Tri };

export type Site = {
  trade: TradeId;
  /** The drawn page. Sites from before it existed have none and keep their old design. */
  rich: Rich | null; sizes: Sizes; finder: { ask: Tri; ways: Way[] }; plan: Plan; heads: Partial<Record<HeadId, Head>>;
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
  batches: Batch[]; offers: Offer[]; praise: Praise[];
  /** Places a home service goes to. */
  areas: { id: string; name: Tri }[];
  /** The 14 digits that every food business has. */
  fssai: string;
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
  /** When this Autopay was approved. The first payment can take the bank some days. */
  since?: number | null;
  /** When Razorpay wrote the newest notice that counted, so that a late one can't undo it. */
  newsAt?: number;
  /** A payment window opened to replace an Autopay whose payment failed. The old one counts until this one is approved. */
  next?: { provider: Bill["provider"]; sub: string; priceInr: number; startAt: number | null } | null;
  /** Subscriptions that were replaced and that Razorpay hasn't closed yet. Each is tried again until it is, because an open one can still charge. */
  old?: string[];
  charges: { at: number; inr: number; id: string }[];
};

export type Status = "building" | "review" | "changes" | "approved" | "declined";
export type Clinic = {
  id: string;
  slug: string;
  email: string;
  createdAt: number;
  /** `clinic` is the name of the business and `doctor` the person in charge, whatever its trade. */
  trade: TradeId;
  apply: { clinic: string; doctor: string; kind: string; area: string; phone: string; role: string };
  status: Status;
  /** Switched off by Proveo, whatever the plan says. */
  held: boolean;
  draft: Site;
  /** The last approved version. Patients see it once the clinic has turned the site on. */
  live: Site | null;
  submittedAt: number | null;
  /** The end of the working day by which Proveo said it would answer. Kept, so that the promise doesn't move. */
  dueBy: number | null;
  approvedAt: number | null;
  reviewNote: string;
  /** The free days start when the clinic turns its approved site on, never before. Until then both of these are empty. */
  onAt: number | null;
  trialEndsAt: number | null;
  bill: Bill;
  ai: { steps: number; day: string; today: number; micro: number; /** A first build whose facts are saved and whose drawing is still to be asked for: until when, and what it was told. */ half?: { till: number; told: string; unsure: boolean } | null };
  /** Reminders already sent, so none goes twice. */
  sent: Record<string, number>;
  /** `by` names the person at Proveo who did it. It is never shown to the business. */
  log: { at: number; what: string; by?: string }[];
  /** What the clinic and Proveo wrote to each other about this site. */
  talk: { at: number; from: "clinic" | "proveo"; text: string; by?: string }[];
  /** Google's own number for this place. The only thing from Google Maps that may be kept. */
  place: string;
  wa: WaSetup;
  /** The business's own domain, beside its address under ours. It never replaces that one. */
  domain?: OwnDomain | null;
  /** Every email about this clinic: when, to whom and what about. Never its words. */
  mails: { at: number; to: "clinic" | "proveo"; subject: string; went: "test" | "sent" | "failed" }[];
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
  picking?: boolean;
  /** What it is for, in the words of the business's own list. Never typed by the visitor, and never kept for a clinic. */
  about?: Tri;
  /** For a class: which batch. */
  batch?: string;
  answeredAt?: number | null; told?: "whatsapp" | "failed" | null;
};

/** One email, as facts and words. lib/letters.ts turns it into the finished message. */
export type Letter = {
  to: "clinic" | "proveo"; subject: string; preview: string; heading: string; paras: string[]; quote?: { by: string; text: string };
  rows?: [string, string][]; button?: { label: string; path: string }; step?: 1 | 2 | 3 | 4 | 5; tone: "good" | "wait" | "stop" | "plain"; clinic: string; address: string; ref: string;
};

export const WHEN = ["now", "months", "look"] as const;
/** Someone who told us they would like a website, before applying or signing in. */
export type Interest = {
  id: string; at: number; trade: TradeId; /** The kind in their own words, when it is none of ours. */ kind: string; name: string; business: string; area: string; email: string; phone: string;
  when: (typeof WHEN)[number]; note: string; done: boolean; /** Where Proveo is with this person, and Proveo's own note about them. */ status?: "new" | "contacted" | "joined" | "closed"; remark?: string; /** The clinic that this person later applied for. */ clinic: string; mails: Clinic["mails"]; demo?: boolean;
};
