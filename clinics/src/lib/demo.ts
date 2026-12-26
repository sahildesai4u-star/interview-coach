import "server-only";
import { DAY, TEST } from "./config";
import { emptyBill } from "./billing";
import { SAMPLES } from "./samples";
import { PICTURES } from "./sample-photos";
import { create, read, remove, saveFile, update } from "./store";
import { editAccount } from "./account";
import { noWa } from "./clinics";
import { emptySite } from "./rules";
import type { Clinic, Enquiry, Site } from "./types";

export const DEMO_EMAIL = "demo-clinic@example.com";
const IDS = { sunrise: "5a11d0000000000000000001", patang: "5a11d0000000000000000002", setu: "5a11d0000000000000000003", drishti: "5a11d0000000000000000004" };

/** Puts four made-up clinics into a test copy: one in its free days, one waiting for approval, one paused and one that AI has not built yet. */
export async function seed(again = false) {
  if (!TEST) throw new Error("Test copies only");
  if (!again && (await read(`clinic/${IDS.drishti}`))) return IDS.sunrise;
  const now = Date.now();
  const make = (id: string, slug: string, site: Site, doctor: string, area: string, more: Partial<Clinic>): Clinic => ({
    id, slug, email: DEMO_EMAIL, createdAt: now - 3 * DAY, apply: { clinic: site.name.en, doctor, kind: site.kind.en, area, phone: site.phone, role: "Doctor" }, status: "building", held: false, draft: site, live: null,
    submittedAt: null, approvedAt: null, reviewNote: "", trialEndsAt: null, bill: emptyBill(), ai: { steps: 1, day: "", today: 0, micro: 0 }, sent: {}, log: [{ at: now - 3 * DAY, what: "Applied" }], outbox: [], shift: 0, demo: true, talk: [], place: "", wa: noWa(), ...more,
  });
  const all = [
    make(IDS.sunrise, "sunrise-family", SAMPLES.sunrise, "Dr. Asha Namuna", "Nerul, Navi Mumbai", { status: "approved", live: SAMPLES.sunrise, submittedAt: now - 2 * DAY, approvedAt: now - DAY, trialEndsAt: now + 13 * DAY, wa: { number: "+910000000001", on: true, lang: "en", askedAt: now - DAY, yesAt: now - DAY, failedAt: null }, log: [{ at: now - DAY, what: "Approved. Free days started" }, { at: now - 2 * DAY, what: "Site sent for approval" }, { at: now - 3 * DAY, what: "Applied" }] }),
    make(IDS.patang, "patang-children", SAMPLES.patang, "Dr. Ravi Udaharan", "Vashi, Navi Mumbai", { status: "review", submittedAt: now - DAY / 4, log: [{ at: now - DAY / 4, what: "Site sent for approval" }, { at: now - 3 * DAY, what: "Applied" }] }),
    make(IDS.setu, "setu-physio", SAMPLES.setu, "Meera Drishtant (PT)", "Belapur, Navi Mumbai", { status: "approved", live: SAMPLES.setu, createdAt: now - 22 * DAY, approvedAt: now - 20 * DAY, trialEndsAt: now - 6 * DAY, log: [{ at: now - 20 * DAY, what: "Approved. Free days started" }] }),
    make(IDS.drishti, "drishti-sample", { ...emptySite(), world: "mor", phone: "+910000000004", name: { en: "Drishti Sample Eye Clinic", mr: "", hi: "" }, kind: { en: "Eye clinic", mr: "", hi: "" } }, "Dr. Neha Namuna", "Seawoods, Navi Mumbai", { createdAt: now, ai: { steps: 0, day: "", today: 0, micro: 0 }, log: [{ at: now, what: "Applied" }] }),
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
