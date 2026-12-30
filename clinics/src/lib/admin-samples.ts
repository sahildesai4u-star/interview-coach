import "server-only";
import { emptyBill } from "./billing";
import type { OwnDomain } from "./domain-rules";
import { newId } from "./session";
import { noWa } from "./clinics";
import { DAY, TEST } from "./config";
import { emailKey } from "./keys";
import { create, read, update } from "./store";
import { TRADE_SAMPLES } from "./samples-trades";
import { seed } from "./demo";
import { dueAfter } from "./workdays";
import { editAccount } from "./account";
import type { Bill, Clinic, Interest, Site, TradeId } from "./types";

// Made-up businesses for trying the admin on a test copy, so that every state has someone in it: late, waiting for a second look,
// paying, failing to pay, switched off, declined. No real person, number or address is used.
const id = (n: number) => `5a11d1${String(n).padStart(18, "0")}`;
const H = DAY / 24;

export async function plant(again = false) {
  if (!TEST) return;
  if (!again && (await read(`clinic/${id(6)}`))) return;
  await seed(again);
  if (again) await update<object>("settings", () => ({}), () => ({}));
  const now = Date.now(), S = TRADE_SAMPLES as Record<string, Site>;
  const named = (t: string, name: string, more: Partial<Site> = {}, mr = "", hi = mr): Site => ({ ...S[t], ...more, name: { en: name, mr, hi } });
  const bill = (b: Partial<Bill>): Bill => ({ ...emptyBill(), provider: "practice", sub: `practice_${newId()}`, priceInr: 999, ...b });
  const paid = (n: number, first: number) => Array.from({ length: n }, (_, i) => ({ at: first + (n - 1 - i) * 30 * DAY, inr: 999, id: `pay_practice_s${n}${i}` }));
  const make = (n: number, slug: string, site: Site, who: string, area: string, kind: string, more: Partial<Clinic>): Clinic => ({
    id: id(n), slug, email: `owner-${n}@example.com`, trade: site.trade, createdAt: now - 6 * DAY, apply: { clinic: site.name.en, doctor: who, kind, area, phone: `+9100000001${String(n).padStart(2, "0")}`, role: "Owner" }, status: "building", held: false, draft: { ...site, phone: `+9100000001${String(n).padStart(2, "0")}` }, live: null,
    submittedAt: null, dueBy: null, approvedAt: null, reviewNote: "", onAt: null, trialEndsAt: null, bill: emptyBill(), ai: { steps: 4, day: "", today: 0, micro: 41_000 + n * 3700 }, sent: {}, log: [{ at: now - 6 * DAY, what: "Applied" }], outbox: [], mails: [], shift: 0, demo: true, talk: [], place: "", wa: noWa(), ...more,
  });
  const m = (at: number, subject: string, went: "test" | "failed" = "test", to: "clinic" | "proveo" = "clinic") => ({ at, to, subject, went });
  const own = (name: string, more: Partial<OwnDomain>): OwnDomain => ({ name, code: "5a11d1sample", addedAt: now - 4 * DAY, provenAt: now - 3 * DAY, readyAt: now - 3 * DAY, onAt: null, badAt: null, checkedAt: now - 5 * H, lines: [{ key: "proof", ok: true, say: "We found your code, so we know that the domain is yours." }, { key: "root", ok: true, say: "Your domain points to your site." }, { key: "www", ok: true, say: `www.${name} points to your site too.` }], ...more });
  const akhada = named("gym", "Namuna Akhada", {}, "नमुना आखाडा", "नमूना अखाड़ा"), rasoi = named("food", "Udaharan Rasoi", {}, "उदाहरण रसोई"), rasoiNew: Site = { ...rasoi, rates: rasoi.rates.map((r, i) => (i === 0 ? { ...r, price: (r.price ?? 0) + 20 } : r)), offers: [{ id: "new1", text: { en: "Free chai with every breakfast plate", mr: "प्रत्येक नाश्त्यासोबत चहा मोफत", hi: "हर नाश्ते के साथ चाय मुफ़्त" }, till: new Date(now + 20 * DAY).toISOString().slice(0, 10) }] };
  const varga = named("classes", "Drishtant Classes"), dukan = named("shop", "Sample Saree Centre"), ghar = named("home", "Namuna Pest Care"), photo = named("other", "Example Mandap Decorators"), nails = named("salon", "Sample Nail Studio");
  const all = [
    make(1, "namuna-akhada", akhada, "Vikram Namuna", "Kharghar, Navi Mumbai", "Gym", {
      status: "review", submittedAt: now - 5 * DAY, dueBy: now - 20 * H, talk: [{ at: now - 3 * H, from: "clinic", text: "We open the new floor on Friday. Will the site be ready by then?" }],
      log: [{ at: now - 5 * DAY, what: "Site sent for approval" }, { at: now - 6 * DAY, what: "Applied" }], mails: [m(now - 3 * H, "Namuna Akhada wrote to you", "test", "proveo"), m(now - 5 * DAY, "we have your site"), m(now - 6 * DAY, "your address is kept")],
    }),
    make(2, "udaharan-rasoi", rasoiNew, "Lata Udaharan", "Panvel", "Tiffin and home kitchen", {
      status: "review", live: rasoi, createdAt: now - 84 * DAY, submittedAt: now - 9 * H, dueBy: dueAfter(now - 9 * H), approvedAt: now - 81 * DAY, onAt: now - 80 * DAY, trialEndsAt: now - 66 * DAY,
      bill: bill({ status: "active", startAt: now - 66 * DAY, paidUntil: now + 24 * DAY, charges: paid(3, now - 66 * DAY) }), wa: { number: "+910000000102", on: true, lang: "mr", askedAt: now - 79 * DAY, yesAt: now - 79 * DAY, failedAt: null },
      log: [{ at: now - 9 * H, what: "Changes sent for approval" }, { at: now - 6 * DAY, what: "Payment received, ₹999" }, { at: now - 80 * DAY, what: "Site turned on. Free days started" }], mails: [m(now - 9 * H, "we have your changes"), m(now - 6 * DAY, "₹999 received")], domain: own("udaharan-rasoi.example", {}),
    }),
    make(3, "drishtant-classes", varga, "Sunil Drishtant", "Thane", "Entrance exam coaching", {
      status: "approved", live: varga, createdAt: now - 52 * DAY, submittedAt: now - 50 * DAY, approvedAt: now - 48 * DAY, onAt: now - 47 * DAY, trialEndsAt: now - 33 * DAY,
      bill: bill({ status: "pending", startAt: now - 33 * DAY, paidUntil: now - 3 * DAY, failedAt: now - 3 * DAY, charges: paid(1, now - 33 * DAY) }),
      log: [{ at: now - 3 * DAY, what: "Payment failed, the bank will try again" }, { at: now - 33 * DAY, what: "Payment received, ₹999" }], domain: own("drishtant-classes.example", { onAt: now - 30 * DAY, badAt: now - 2 * DAY, lines: [{ key: "proof", ok: true, say: "We found your code, so we know that the domain is yours." }, { key: "root", ok: false, say: "Your domain still points to 203.0.113.7. Change that A record to 75.2.60.5. If it can’t be changed, switch off “parking” or “forwarding” for the domain first." }] }), mails: [m(now - 3 * DAY, "your payment didn't go through"), m(now - 2 * H, "a reminder about your payment", "failed")],
    }),
    make(4, "sample-saree", dukan, "Farida Sample", "Dadar, Mumbai", "Clothing boutique", {
      status: "approved", held: true, live: dukan, reviewNote: "Two offers name a brand that hasn't agreed. Please take the name out.", createdAt: now - 30 * DAY, submittedAt: now - 29 * DAY, approvedAt: now - 28 * DAY, onAt: now - 27 * DAY, trialEndsAt: now - 13 * DAY,
      bill: bill({ status: "active", startAt: now - 13 * DAY, paidUntil: now + 17 * DAY, charges: paid(1, now - 13 * DAY) }), talk: [{ at: now - 2 * DAY, from: "proveo", text: "Two offers name a brand that hasn't agreed. Please take the name out." }], log: [{ at: now - 2 * DAY, what: "Site switched off by Proveo" }],
    }),
    make(5, "namuna-pest", ghar, "Anil Namuna", "Kalyan", "Pest control", { status: "changes", submittedAt: now - 4 * DAY, reviewNote: "Please name the areas you go to, and the days you work.", talk: [{ at: now - 2 * DAY, from: "proveo", text: "Please name the areas you go to, and the days you work." }], log: [{ at: now - 2 * DAY, what: "Asked for changes" }] }),
    make(6, "example-mandap", photo, "Joseph Example", "Vasai", "Mandap and stage decoration", { status: "approved", live: photo, createdAt: now - 14 * DAY, submittedAt: now - 13 * DAY, approvedAt: now - 12.5 * DAY, onAt: now - 12 * DAY, trialEndsAt: now + 2 * DAY, wa: { number: "+910000000106", on: true, lang: "en", askedAt: now - 5 * DAY, yesAt: null, failedAt: null }, log: [{ at: now - 12 * DAY, what: "Site turned on. Free days started" }], domain: own("example-mandap.example", { onAt: now - 2 * DAY }) }),
    make(7, "sample-nails", nails, "Priti Sample", "Andheri, Mumbai", "Nail studio", { status: "declined", reviewNote: "The menu lists fillers, and those need a doctor.", submittedAt: now - 8 * DAY, createdAt: now - 9 * DAY, log: [{ at: now - 7 * DAY, what: "Declined" }] }),
  ];
  for (const c of all) { await create(`slug/${c.slug}`, { id: c.id }); await update<Clinic>(`clinic/${c.id}`, () => c, () => c); await editAccount(c.email, (x) => ({ ...x, clinics: [c.id] })); }
  const leaves: [TradeId, string, string, string, string, Interest["when"], number, string, Interest["status"]?, string?][] = [
    ["other", "Driving school", "Sameer Udaharan", "Namuna Motor Training", "Ulhasnagar", "now", 2, "Can people book a trial drive?"], ["salon", "", "Nisha Example", "Example Beauty Lounge", "Vashi", "now", 7, ""], ["other", "Pet grooming", "Rohit Sample", "", "Powai, Mumbai", "months", 26, "I work from a van."],
    ["classes", "", "Meera Drishtant", "Drishtant Abacus", "Dombivli", "months", 31, "", "contacted", "Called on Friday. Wants to start after the exams."], ["other", "Driving school", "Imran Namuna", "City Sample Driving", "Mumbra", "look", 52, ""], ["food", "", "Asha Udaharan", "Udaharan Bakes", "Nerul", "now", 75, "Only cakes to order.", "joined"],
    ["other", "Wedding cards", "Kiran Example", "Example Cards", "Pune", "look", 120, "", "closed", "Only wanted a price."], ["gym", "", "Tara Namuna", "Namuna Zumba", "Airoli", "months", 140, ""],
  ];
  for (const [i, [trade, kind, name, business, area, when, h, note, status, remark]] of leaves.entries()) {
    const email = `interest-${i + 1}@example.com`, x: Interest = { id: id(50 + i), at: now - h * H, trade, kind, name, business, area, email, phone: "", when, note, done: Boolean(status && status !== "new"), clinic: "", demo: true, mails: [{ at: now - h * H, to: "clinic", subject: "thank you, we have your name", went: "test" }], ...(status ? { status } : {}), ...(remark ? { remark } : {}) };
    await update<Interest>(`interest/${emailKey(email)}`, () => x, () => x);
  }
  // What AI cost on the days before today, where the test copy has no record of its own.
  for (let i = 1; i < 31; i++) { const d = new Date(now + 330 * 60_000 - i * DAY).toISOString().slice(0, 10), k = (i * 7919) % 5; await create(`ledger/${d}`, { micro: k ? k * 46_000 : 0, steps: k * 3 }); }
}
