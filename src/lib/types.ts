export type Lang = "en" | "mr" | "hi";
export const LANGS: Lang[] = ["en", "mr", "hi"];
export type Tri = Record<Lang, string>;
export const WORLDS = ["neem", "kites", "lotus", "mogra", "sealink", "jaali"] as const;
export type WorldId = (typeof WORLDS)[number];
export const ICONS = ["stethoscope", "child", "tooth", "heart", "bone", "eye", "skin", "syringe", "flask", "scan", "lungs", "mother", "ear", "pill", "bandage", "mind", "bed", "drop"] as const;
export type IconId = (typeof ICONS)[number];
/** Opening and closing time, "09:30" to "13:00". */
export type Slot = [string, string];

export type Service = { id: string; icon: IconId; title: Tri; line: Tri };
export type Doctor = { id: string; name: Tri; role: Tri; quals: string; reg: string; council: string };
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
  photo: string;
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
  /** Test copies only: emails that would have gone out, and how far the clock was moved. */
  outbox: { at: number; to: string; subject: string; text: string }[];
  shift: number;
  demo?: boolean;
};

export type Enquiry = { id: string; at: number; name: string; phone: string; day: string; time: string; done: boolean };
