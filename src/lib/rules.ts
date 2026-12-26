import { ALWAYS, FIRSTS, GOOD, ICONS, LANGS, LETTERS, MOTIONS, OPENINGS, PAINTS, PAYS, SECTIONS, SPOKEN, WORLDS, type Doctor, type Lang, type Rate, type SectionId, type Service, type Site, type Slot, type Tri } from "./types.ts";

// ---------- addresses ----------

/** Names that Proveo, its mail and its other sites use or may use, and names that would mislead a patient. */
const RESERVED = new Set(
  "www mail email smtp imap pop webmail autodiscover autoconfig cpanel ftp ns ns1 ns2 mx dns api app apps admin administrator root desk login signin signup account accounts auth oauth sso billing pay payment payments razorpay autopay checkout support help status docs blog news static assets cdn img images media files studio clinics clinic hospital hospitals doctor doctors health careers jobs test tests testing demo dev staging preview sandbox proveo interviewly employers team teams kit gussa security abuse postmaster hostmaster webmaster info contact about legal terms privacy brevo sendinblue brand em links track click go get my me home web site sites shop store".split(" "),
);
const FAMOUS = /proveo|apollo|fortis|aiims|medanta|lilavati|kokilaben|practo|razorpay|phonepe|paytm|whatsapp|(^|-)(manipal|hinduja|jaslok|wockhardt|pharmeasy|1mg|ayushman|abha|govt|government|nmc|mmc|municipal|nmmc|bmc|police|bank|gpay|upi|google|facebook|instagram|amazon|login|verify|secure|kyc|otp|refund)(-|$)/;

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ").replace(/\bdr\.?\s+/g, "dr ").replace(/['’.]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 32).replace(/-+$/, "");

/** Why an address can't be used, or null. */
export function slugProblem(slug: string): string | null {
  if (slug.length < 4) return "Use at least 4 letters or numbers.";
  if (slug.length > 32) return "Keep it to 32 letters or fewer.";
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return "Use small letters, numbers and single hyphens.";
  if (/^\d+$/.test(slug)) return "Add a few letters.";
  if (RESERVED.has(slug)) return "Proveo keeps this one for itself. Try adding your area.";
  if (FAMOUS.test(slug)) return "This could be mistaken for another organisation. Try your clinic's own name.";
  return null;
}

// ---------- words a clinic can't use ----------

// National Medical Commission guidelines of 6 October 2026: a clinic may inform, not promote. No reviews from patients,
// no promises of a result, no "best", no offers. The same rules apply in all three languages.
const CLAIMS: [RegExp, string][] = [
  [/\b(the\s+)?best\b(?!\s+(time|way|number)\b)/i, "best"],
  [/\bno\.?\s*1\b|#\s*1\b|\bnumber\s+one\b/i, "No. 1"],
  [/\b(top|leading|finest|world[- ]class|unmatched|most trusted|renowned|famous)\b(?!\s*(floor|of))/i, "a word that ranks the clinic"],
  [/\bguarante\w*/i, "guarantee"],
  [/\b100\s*%|\b100\s+per\s*cent/i, "100%"],
  [/\b(permanent(ly)?|complete(ly)?|instant(ly)?|miracle)\s+(cure\w*|relief|result\w*|heal\w*)|\bcures?\b/i, "a promise of cure"],
  [/\b(painless|side[- ]effect[- ]free|risk[- ]free|success rate)\b/i, "a promise about results"],
  [/\b(discount\w*|cash\s?back|limited (time )?offer|special offer|\d+\s*%\s*off|free (check|consult)\w*)/i, "an offer"],
  [/\b(testimonials?|happy patients|patient reviews?|success stor(y|ies)|before and after)\b/i, "patient reviews"],
  [/सर्वोत्तम|सर्वोत्कृष्ट|सर्वश्रेष्ठ|सबसे अच्छ|सबसे बेहतर|नंबर\s*(१|1|वन)|अग्रगण्य|नामांकित|प्रसिद्ध/, "a word that ranks the clinic"],
  [/हमखास|खात्रीशीर|गारंटी|गॅरंटी|शर्तिया|(१००|100)\s*(%|टक्के|प्रतिशत)/, "a promise of results"],
  [/कायमचा इलाज|पूर्ण बरे|जड़ से|पूरी तरह ठीक|वेदनारहित उपचार|दर्द रहित इलाज/, "a promise of cure"],
  [/सवलत|कॅशबॅक|छूट|कैशबैक|मोफत तपासणी|मुफ़्त जाँच|मुफ्त जांच/, "an offer"],
];
export function claimIn(text: string): string | null {
  for (const [re, label] of CLAIMS) { const m = re.exec(text); if (m) return `${m[0].trim()}` === label ? label : `${m[0].trim()}`; }
  return null;
}

// ---------- cleaning ----------

export const words = (v: unknown, max: number) => String(v ?? "").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
/** Like `words`, but keeps the line breaks of a message. */
export const lines = (v: unknown, max: number) => String(v ?? "").split(/\r?\n/).map((x) => words(x, max)).join("\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
export const tri = (v: unknown, max: number): Tri => {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return { en: words(o.en, max), mr: words(o.mr, max), hi: words(o.hi, max) };
};
const western = (s: string) => s.replace(/[०-९]/g, (d) => String("०१२३४५६७८९".indexOf(d)));
/** An Indian phone number as 10 digits with a leading +91, or a landline as typed. Empty when it isn't one. */
export function phoneNumber(v: unknown): string {
  const d = western(String(v ?? "")).replace(/\D/g, "").replace(/^(0091|91(?=\d{10}$)|0(?=\d{10}$))/, "");
  return d.length === 10 ? `+91${d}` : "";
}
export const showPhone = (p: string) => (/^\+91\d{10}$/.test(p) ? `${p.slice(3, 8)} ${p.slice(8)}` : p);
export const emailOk = (s: string) => /^[^\s@<>"']{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(s) && s.length < 120;

const id = (v: unknown, i: number, p: string) => (/^[a-z0-9]{1,12}$/.test(String(v)) ? String(v) : `${p}${i}${Math.random().toString(36).slice(2, 6)}`);
const time = (v: unknown) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(String(v)) ? String(v) : null);
export function slots(v: unknown): Slot[] {
  if (!Array.isArray(v)) return [];
  const out = v.map((s) => (Array.isArray(s) ? [time(s[0]), time(s[1])] : [null, null])).filter((s): s is Slot => Boolean(s[0] && s[1] && s[0]! < s[1]!));
  out.sort((a, b) => a[0].localeCompare(b[0]));
  return out.filter((s, i) => i === 0 || s[0] >= out[i - 1][1]).slice(0, 3);
}
/** Only a Google Maps link, since it opens on every visitor's phone. */
export const mapLink = (v: unknown) => {
  try {
    const u = new URL(String(v ?? "").trim());
    const ok = u.protocol === "https:" && !u.username && !u.port && (["maps.app.goo.gl", "maps.google.com", "maps.google.co.in"].includes(u.hostname) || (/^(www\.)?google\.(com|co\.in)$/.test(u.hostname) && u.pathname.startsWith("/maps")) || (u.hostname === "goo.gl" && u.pathname.startsWith("/maps")));
    return ok ? u.toString().slice(0, 500) : "";
  } catch { return ""; }
};

const link = (v: unknown, ok: (u: URL) => boolean) => { try { const t = String(v ?? "").trim(), u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`); return t && u.protocol === "https:" && !u.username && !u.port && ok(u) ? u.toString().slice(0, 500) : ""; } catch { return ""; } };
/** The clinic's own page on Google, where its reviews are. */
export const reviewLink = (v: unknown) => mapLink(v) || link(v, (u) => (u.hostname === "g.page" && u.pathname.startsWith("/r/")) || (u.hostname === "search.google.com" && u.pathname.startsWith("/local/")));
const onHost = (...hosts: string[]) => (u: URL) => hosts.includes(u.hostname.replace(/^(www|m)\./, "")) && u.pathname.length > 1;
export const socialLink = { instagram: (v: unknown) => link(v, onHost("instagram.com")), facebook: (v: unknown) => link(v, onHost("facebook.com", "fb.com", "fb.me")), youtube: (v: unknown) => link(v, onHost("youtube.com", "youtu.be")) };
const some = <T extends string>(v: unknown, from: readonly T[], max = 99): T[] => (Array.isArray(v) ? [...new Set(v.map(String))].filter((x): x is T => (from as readonly string[]).includes(x)).slice(0, max) : []);
const oneOf = <T extends string>(v: unknown, from: readonly T[]): T => ((from as readonly string[]).includes(String(v)) ? (v as T) : from[0]);
const file = (v: unknown) => (/^[a-z0-9]{20,40}$/.test(String(v)) ? String(v) : "");
/** Every part exactly once: the clinic's order first, then any part it never moved, in its usual place. */
export function orderOf(v: unknown): SectionId[] {
  const mine = some(v, SECTIONS), out = [...mine];
  SECTIONS.forEach((x, i) => { if (!out.includes(x)) { const after = SECTIONS.slice(0, i).reverse().find((y) => out.includes(y)); out.splice(after ? out.indexOf(after) + 1 : 0, 0, x); } });
  return out;
}

export const emptySite = (): Site => ({
  name: tri(0, 0), kind: tri(0, 0), tagline: tri(0, 0), intro: tri(0, 0), world: "neem", tone: 0, services: [], doctors: [], rates: [], ratesOn: "",
  hours: [[], [], [], [], [], [], []], notice: tri(0, 0), phone: "", whatsapp: "", address: tri(0, 0), landmark: tri(0, 0), map: "", clinicReg: "", ask: true, photo: "",
  logo: "", photos: [], letters: "", paint: "", corners: "soft", motion: "lively", opening: "side", clock: false, first: "ask", langs: [...LANGS], order: [...SECTIONS], hidden: [], pays: [], good: [], spoken: [], faq: [], reviews: "", links: { instagram: "", facebook: "", youtube: "" },
});

/** Rebuilds a site from anything sent to us, keeping only known fields, plain words and sensible sizes. */
export function cleanSite(v: unknown): Site {
  const s = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const arr = (x: unknown) => (Array.isArray(x) ? (x as Record<string, unknown>[]).filter((y) => y && typeof y === "object") : []);
  return {
    name: tri(s.name, 70), kind: tri(s.kind, 60), tagline: tri(s.tagline, 110), intro: tri(s.intro, 420),
    world: (WORLDS as readonly string[]).includes(String(s.world)) ? (s.world as Site["world"]) : "neem",
    tone: s.tone === 1 ? 1 : 0,
    services: arr(s.services).slice(0, 12).map((x, i): Service => ({ id: id(x.id, i, "s"), icon: (ICONS as readonly string[]).includes(String(x.icon)) ? (x.icon as Service["icon"]) : "stethoscope", title: tri(x.title, 60), line: tri(x.line, 150) })),
    doctors: arr(s.doctors).slice(0, 12).map((x, i): Doctor => ({ id: id(x.id, i, "d"), name: tri(x.name, 70), role: tri(x.role, 70), quals: words(x.quals, 120), reg: words(x.reg, 40), council: words(x.council, 70), photo: file(x.photo) })),
    rates: arr(s.rates).slice(0, 150).map((x, i): Rate => {
      const n = typeof x.price === "number" ? x.price : x.price === null || x.price === "" || x.price === undefined ? NaN : Number(western(String(x.price)).replace(/[₹,\s]/g, ""));
      return { id: id(x.id, i, "r"), name: tri(x.name, 90), price: Number.isFinite(n) && n >= 0 && n <= 9_999_999 ? Math.round(n) : null, ...(x.from === true ? { from: true } : {}), ...(x.check === true ? { check: true } : {}) };
    }),
    ratesOn: /^\d{4}-\d\d-\d\d$/.test(String(s.ratesOn)) ? String(s.ratesOn) : "",
    hours: Array.from({ length: 7 }, (_, i) => slots(Array.isArray(s.hours) ? s.hours[i] : [])),
    notice: tri(s.notice, 160),
    phone: phoneNumber(s.phone), whatsapp: phoneNumber(s.whatsapp),
    address: tri(s.address, 220), landmark: tri(s.landmark, 120), map: mapLink(s.map), clinicReg: words(s.clinicReg, 60),
    ask: s.ask !== false,
    photo: file(s.photo), logo: file(s.logo),
    photos: arr(s.photos).filter((x) => file(x.file)).slice(0, 12).map((x, i) => ({ id: id(x.id, i, "p"), file: file(x.file), caption: tri(x.caption, 90) })),
    letters: oneOf(s.letters, LETTERS), paint: oneOf(s.paint, PAINTS), corners: s.corners === "square" ? "square" : "soft", motion: oneOf(s.motion, MOTIONS), opening: oneOf(s.opening, OPENINGS), clock: s.clock === true, first: oneOf(s.first, FIRSTS),
    langs: some(s.langs, LANGS).length ? some(s.langs, LANGS) : [...LANGS], order: orderOf(s.order), hidden: some(s.hidden, SECTIONS).filter((x) => !ALWAYS.includes(x)),
    pays: some(s.pays, PAYS), good: some(s.good, GOOD), spoken: some(s.spoken, SPOKEN), faq: arr(s.faq).slice(0, 10).map((x, i) => ({ id: id(x.id, i, "q"), q: tri(x.q, 120), a: tri(x.a, 400) })),
    reviews: reviewLink(s.reviews), links: { instagram: socialLink.instagram((s.links as Record<string, unknown>)?.instagram), facebook: socialLink.facebook((s.links as Record<string, unknown>)?.facebook), youtube: socialLink.youtube((s.links as Record<string, unknown>)?.youtube) },
  };
}

// ---------- is it ready? ----------

export type Finding = { where: "words" | "services" | "doctors" | "rates" | "hours" | "contact" | "photos" | "good"; text: string; must: boolean };
const NAMES = { en: "English", mr: "Marathi", hi: "Hindi" };

/** What a clinic still has to fix before sending its site for approval. `must` items stop it, the rest are advice. */
export function findings(s: Site): Finding[] {
  const out: Finding[] = [];
  const add = (where: Finding["where"], text: string, must = true) => out.push({ where, text, must });
  const missing = (t: Tri) => s.langs.filter((l) => !t[l]).map((l) => NAMES[l]).join(" and ");
  for (const [k, label] of [["name", "clinic's name"], ["kind", "kind of clinic"], ["tagline", "headline"], ["intro", "introduction"]] as const) if (missing(s[k])) add("words", `The ${label} is missing in ${missing(s[k])}.`);
  if (!s.name.en) { if (!s.langs.includes("en")) add("words", "Write the clinic's name in English letters too. Emails and Google need it."); }
  if (!s.services.length) add("services", "Add at least one service.");
  if (!s.doctors.length) add("doctors", "Add at least one doctor, with qualifications and registration number.");
  s.doctors.forEach((d) => {
    const n = d.name.en || "A doctor";
    if (missing(d.name)) add("doctors", `${n}: the name is missing in ${missing(d.name)}.`);
    if (!d.quals) add("doctors", `${n}: add the qualifications.`);
    if (!d.reg) add("doctors", `${n}: add the medical council registration number.`);
  });
  if (!s.hours.some((h) => h.length)) add("hours", "Add the days and hours you are open.");
  if (!s.phone) add("contact", "Add a phone number that patients can call.");
  if (missing(s.address)) add("contact", `The address is missing in ${missing(s.address)}.`);
  const check = s.rates.filter((r) => r.check).length;
  if (check) add("rates", `Compare ${check} ${check === 1 ? "rate" : "rates"} with your own list and tick ${check === 1 ? "it" : "them"}.`);
  s.rates.forEach((r) => { if (r.price === null && !r.check) add("rates", `${r.name.en || "A rate"}: add the price.`); if (missing(r.name)) add("rates", `${r.name.en || r.name.mr || r.name.hi || "A rate"}: the name is missing in ${missing(r.name)}.`); });
  const twice = s.rates.find((r, i) => r.name.en && s.rates.some((x, j) => j > i && x.name.en.toLowerCase() === r.name.en.toLowerCase()));
  if (twice) add("rates", `“${twice.name.en}” is in the list twice. Rename or remove one.`);
  if (!s.rates.length) add("rates", "You have no rate list yet. Patients look for it, and the new Maharashtra bill asks for one once it is in force.", false);
  if (!s.map) add("contact", "Add your Google Maps link so patients can find the door.", false);
  s.faq.forEach((f) => { const n = f.q.en || f.q.mr || f.q.hi || "A question"; if (missing(f.q) || missing(f.a)) add("good", `“${n}”: the question or its answer is missing in ${missing(f.q) || missing(f.a)}.`); });
  if (!s.photo && !s.photos.length) add("photos", "Add a photo or two of the front door and the waiting room. Patients like to know the place.", false);
  if (s.opening === "photo" && !s.photo) add("photos", "Your opening is set to show your photo, but there is no main photo yet. The drawing is shown until then.", false);
  const texts: [Finding["where"], Tri][] = [["words", s.name], ["words", s.kind], ["words", s.tagline], ["words", s.intro], ["words", s.notice], ...s.services.flatMap((x) => [["services", x.title], ["services", x.line]] as [Finding["where"], Tri][]), ...s.doctors.map((d) => ["doctors", d.role] as [Finding["where"], Tri]), ...s.rates.map((r) => ["rates", r.name] as [Finding["where"], Tri]), ...s.faq.flatMap((f) => [["good", f.q], ["good", f.a]] as [Finding["where"], Tri][]), ...s.photos.map((x) => ["photos", x.caption] as [Finding["where"], Tri])];
  const seen = new Set<string>();
  for (const [w, t] of texts) for (const l of LANGS) { const c = claimIn(t[l]); if (c && !seen.has(w + c)) { seen.add(w + c); add(w, `Reword “${c}”. Medical advertising rules don't allow praise, promises or offers.`); } }
  return out;
}

/** Changes that can go live without a new approval: rates, hours, a notice, plain facts from the fixed lists, and how the site looks. */
export function onlyFactsChanged(a: Site, b: Site) {
  const rest = (s: Site) => { const { rates: _r, ratesOn: _o, hours: _h, notice: _n, ask: _a, world: _w, tone: _t, letters: _l, paint: _p, corners: _c, motion: _m, opening: _op, clock: _cl, first: _f, langs: _la, order: _or, hidden: _hi, pays: _pa, good: _g, spoken: _sp, ...x } = s; return JSON.stringify(x); };
  return rest(a) === rest(b);
}

// ---------- open now ----------

export const minutes = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3);
/** Day of the week and minute of the day in India. */
export function india(now: number) { const d = new Date(now + 330 * 60_000); return { day: d.getUTCDay(), min: d.getUTCHours() * 60 + d.getUTCMinutes(), iso: d.toISOString().slice(0, 10) }; }
export type OpenState = { open: true; until: string } | { open: false; day: number; inDays: number; at: string } | { open: false; day: null };
export function openState(hours: Slot[][], now: number): OpenState {
  const { day, min } = india(now);
  const on = hours[day]?.find(([a, b]) => min >= minutes(a) && min < minutes(b));
  if (on) return { open: true, until: on[1] };
  for (let i = 0; i < 8; i++) { const d = (day + i) % 7; const s = hours[d]?.find(([a]) => i > 0 || minutes(a) > min); if (s) return { open: false, day: d, inDays: i, at: s[0] }; }
  return { open: false, day: null };
}
