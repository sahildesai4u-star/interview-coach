import "server-only";
import { DAY, TEST } from "./config";
import { emptyBill } from "./billing";
import { SAMPLES } from "./samples";
import { TRADE_SAMPLES } from "./samples-trades";
import { dueAfter } from "./workdays";
import { PICTURES } from "./sample-photos";
import { create, read, remove, saveFile, update } from "./store";
import { editAccount } from "./account";
import { noWa } from "./clinics";
import { emptySite } from "./rules";
import { dressed } from "./samples-rich";
import { richForKind } from "./rich";
import { TRADE } from "./trades";
import { TRADES, type Clinic, type Enquiry, type Site, type TradeId } from "./types";

export const DEMO_EMAIL = "demo-clinic@example.com";
const IDS = { sunrise: "5a11d0000000000000000001", patang: "5a11d0000000000000000002", setu: "5a11d0000000000000000003", drishti: "5a11d0000000000000000004", salon: "5a11d0000000000000000005", classes: "5a11d0000000000000000006", food: "5a11d0000000000000000007", gym: "5a11d0000000000000000008", shop: "5a11d0000000000000000009", home: "5a11d000000000000000000a", other: "5a11d000000000000000000b" };
const LIVE = { salon: "aarsa-salon", classes: "ganit-varga", food: "kadak-chai", gym: "udaya-yoga", shop: "resham-gully", home: "theek-karo", other: "click-kaka" } as const;
export const SEED_SLUGS = ["sunrise-family", "patang-children", "setu-physio", "drishti-sample", ...Object.values(LIVE)];

/** Puts made-up businesses into a test copy: one of every kind. Most are in their free days, the salon is approved and not turned on yet, one clinic waits for approval, one is paused and one has not been built. */
export async function seed(again = false) {
  if (!TEST) throw new Error("Test copies only");
  if (!again && (await read(`clinic/${IDS.other}`))) return IDS.sunrise;
  const now = Date.now();
  const make = (id: string, slug: string, site: Site, doctor: string, area: string, more: Partial<Clinic>): Clinic => ({
    id, slug, email: DEMO_EMAIL, trade: site.trade, dueBy: null, onAt: null, mails: [], createdAt: now - 3 * DAY, apply: { clinic: site.name.en, doctor, kind: site.kind.en, area, phone: site.phone, role: site.trade === "clinic" ? "Doctor" : "Owner" }, status: "building", held: false, draft: site, live: null,
    submittedAt: null, approvedAt: null, reviewNote: "", trialEndsAt: null, bill: emptyBill(), ai: { steps: 1, day: "", today: 0, micro: 0 }, sent: {}, log: [{ at: now - 3 * DAY, what: "Applied" }], outbox: [], shift: 0, demo: true, talk: [], place: "", wa: noWa(), ...more,
  });
  const sunrise = dressed(SAMPLES.sunrise);
  const all = [
    make(IDS.sunrise, "sunrise-family", sunrise, "Dr. Asha Namuna", "Nerul, Navi Mumbai", { status: "approved", live: sunrise, submittedAt: now - 2 * DAY, approvedAt: now - DAY, onAt: now - DAY, trialEndsAt: now + 13 * DAY, wa: { number: "+910000000001", on: true, lang: "en", askedAt: now - DAY, yesAt: now - DAY, failedAt: null }, log: [{ at: now - DAY, what: "Turned on. Free days started" }, { at: now - DAY, what: "Approved, ready to turn on" }, { at: now - 2 * DAY, what: "Site sent for approval" }, { at: now - 3 * DAY, what: "Applied" }] }),
    make(IDS.patang, "patang-children", SAMPLES.patang, "Dr. Ravi Udaharan", "Vashi, Navi Mumbai", { status: "review", submittedAt: now - DAY / 4, dueBy: dueAfter(now - DAY / 4), log: [{ at: now - DAY / 4, what: "Site sent for approval" }, { at: now - 3 * DAY, what: "Applied" }] }),
    make(IDS.setu, "setu-physio", SAMPLES.setu, "Meera Drishtant (PT)", "Belapur, Navi Mumbai", { status: "approved", live: SAMPLES.setu, createdAt: now - 22 * DAY, approvedAt: now - 20 * DAY, onAt: now - 20 * DAY, trialEndsAt: now - 6 * DAY, log: [{ at: now - 20 * DAY, what: "Turned on. Free days started" }] }),
    make(IDS.drishti, "drishti-sample", { ...emptySite("clinic"), world: "mor", rich: richForKind("clinic", 6), phone: "+910000000004", name: { en: "Drishti Sample Eye Clinic", mr: "", hi: "" }, kind: { en: "Eye clinic", mr: "", hi: "" } }, "Dr. Neha Namuna", "Seawoods, Navi Mumbai", { createdAt: now, ai: { steps: 0, day: "", today: 0, micro: 0 }, log: [{ at: now, what: "Applied" }] }),
    // One of every other kind. The salon has been approved and waits for its owner to turn it on.
    ...(Object.keys(LIVE) as (keyof typeof LIVE)[]).map((k) => { const s = dressed(TRADE_SAMPLES[k]), ready = k === "salon"; return make(IDS[k], LIVE[k], s, s.doctors[0]?.name.en ?? "Sample Owner", s.address.en.split(", ").slice(-2).join(", "), { status: "approved", live: s, submittedAt: now - 2 * DAY, approvedAt: now - DAY, wa: { number: s.whatsapp, on: true, lang: "en", askedAt: now - DAY, yesAt: now - DAY, failedAt: null }, ...(ready ? {} : { onAt: now - DAY, trialEndsAt: now + 13 * DAY }), log: [...(ready ? [] : [{ at: now - DAY, what: "Turned on. Free days started" }]), { at: now - DAY, what: "Approved, ready to turn on" }, { at: now - 2 * DAY, what: "Site sent for approval" }, { at: now - 3 * DAY, what: "Applied" }] }); }),
  ];
  // Saving the same picture again is refused by the storage, which is fine: it is already there.
  await Promise.all(Object.entries(PICTURES).map(([k, v]) => saveFile(`photo/${k}`, Buffer.from(v, "base64"), "image/webp").catch(() => null)));
  for (const c of all) {
    await create(`slug/${c.slug}`, { id: c.id });
    await update<Clinic>(`clinic/${c.id}`, () => c, () => c);
  }
  await editAccount(DEMO_EMAIL, () => ({ email: DEMO_EMAIL, clinics: all.map((c) => c.id) }));
  const day = (n: number) => new Date(now + n * DAY + 330 * 60_000).toISOString().slice(0, 10);
  const asked: Enquiry[] = [
    { id: "demo000001", at: now - 3_600_000, name: "Sample Patient", phone: "+910000000011", day: day(1), time: "10:30", done: false, wa: true, lang: "en", answer: "none" },
    { id: "demo000002", at: now - 20 * 3_600_000, name: "Example Visitor", phone: "+910000000012", day: day(1), time: "18:30", done: true, wa: true, lang: "mr", answer: "confirmed", answeredAt: now - 19 * 3_600_000, told: "whatsapp" },
  ];
  await update<Enquiry[]>(`enquiries/${IDS.sunrise}`, () => asked, () => asked);
  for (const x of Object.values(IDS)) await remove(`wapractice/${x}`).catch(() => null);
  return IDS.sunrise;
}

/** A made-up business of one kind that nobody has built yet, so the builder can be tried from its first screen. */
export async function blank(trade: TradeId) {
  if (!TEST) throw new Error("Test copies only");
  await seed();
  const id = `5a11d00000000000000001${String(TRADES.indexOf(trade)).padStart(2, "0")}`, slug = `try-${trade}`, now = Date.now(), k = TRADE[trade].kinds[0], name = `My ${TRADE[trade].one[0].toUpperCase()}${TRADE[trade].one.slice(1)}`;
  const c: Clinic = {
    id, slug, email: DEMO_EMAIL, trade, createdAt: now, apply: { clinic: name, doctor: "Sample Owner", kind: k.label, area: "Nerul, Navi Mumbai", phone: "+910000000030", role: "Owner" }, status: "building", held: false,
    draft: { ...emptySite(trade), world: k.world, rich: richForKind(trade, 0), phone: "+910000000030", whatsapp: "+910000000030", name: { en: name, mr: "", hi: "" }, kind: { en: k.label, mr: "", hi: "" } }, live: null, submittedAt: null, dueBy: null, approvedAt: null, reviewNote: "", onAt: null, trialEndsAt: null,
    bill: emptyBill(), ai: { steps: 0, day: "", today: 0, micro: 0 }, sent: {}, log: [{ at: now, what: "Applied" }], outbox: [], mails: [], shift: 0, demo: true, talk: [], place: "", wa: noWa(),
  };
  await create(`slug/${slug}`, { id });
  await update<Clinic>(`clinic/${id}`, () => c, () => c);
  await editAccount(DEMO_EMAIL, (x) => (x.clinics.includes(id) ? null : { ...x, clinics: [id, ...x.clinics] }));
  return id;
}
