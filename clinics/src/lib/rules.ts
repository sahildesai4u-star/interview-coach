import { HAND } from "./hosts.ts";
import { cleanRich } from "./rich.ts";
import { TRADE, tradeOf } from "./trades.ts";
import { ALWAYS, FIRSTS, GOOD, ICONS, LANGS, LETTERS, MOTIONS, OPENINGS, PAINTS, PAYS, PERS, SECTIONS, SPOKEN, type Batch, type Doctor, type Head, type HeadId, type Lang, type Rate, type SectionId, type Service, type Site, type Slot, type TradeId, type Tri } from "./types.ts";

// ---------- addresses ----------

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

/** Names that belong to someone else. A clinic called "Dr Shah" is fine; "Tata Motors service" is not ours to open. */
const TAKEN = /\b(tata|reliance|jio|airtel|vodafone|amazon|flipkart|meesho|myntra|nykaa|swiggy|zomato|blinkit|zepto|big ?basket|d ?mart|starbucks|mc ?donald'?s?|kfc|domino'?s|pizza hut|subway|burger king|haldiram'?s?|monginis|chaayos|chai point|theobroma|naturals (salon|ice)|lakm[eé]|jawed habib|vlcc|looks salon|toni ?(&|and) ?guy|gold'?s gym|cult ?fit|anytime fitness|talwalkars|byju'?s|unacademy|physics ?wallah|vedantu|allen|aakash|fiitjee|resonance|kumon|british council|urban company|samsung|lg|whirlpool|godrej|voltas|daikin|apple|google|facebook|instagram|whatsapp|nike|adidas|zara|h&m|fab ?india|biba|tanishq|kalyan jewell\w+|ikea|apollo|fortis|max hospital|manipal|lilavati|kokilaben|hinduja|aiims)\b/i;
const OFFICIAL = /\b(govt|government|ministry|municipal|nmmc|bmc|mcgm|police|court|railway|income tax|passport|aadhaar|aadhar|rto|cbse|icse|ssc board|ncert|nta|ugc|rbi|sbi|hdfc|icici|axis bank|kotak|bank|post office|isro|army|navy)\b/i;
/** Why a business name needs a second look, or null. A board's name in "CBSE maths classes" is only a subject, so classes may use it. */
export function nameProblem(name: string, trade: TradeId): { stop: boolean; text: string } | null {
  const n = words(name, 90), t = TAKEN.exec(n), o = OFFICIAL.exec(n);
  if (t) return { stop: true, text: `“${t[0]}” is another company’s name. If you are its franchise or authorised centre, write to support@proveo.in with the letter, and we open it for you.` };
  if (o && !(trade === "classes" && /cbse|icse|ssc board|ncert|nta/i.test(o[0]))) return { stop: !/police|court|army|navy|bank|post office|railway/i.test(o[0]) || /^\s*(the\s+)?(sbi|hdfc|icici|axis bank|kotak|bank of|police|post office)/i.test(n), text: `“${o[0]}” makes this sound like a government office or a bank. Please use your business’s own name.` };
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

// Other kinds may sell, but not mislead (Consumer Protection Act 2019 and its 2022 rules on misleading advertisements).
// Classes: the coaching guidelines of 13 November 2024 bar promises of marks, ranks, admission or a job, and invented scarcity.
const NOT_TRUE: [RegExp, string][] = [
  [/\bno\.?\s*1\b|#\s*1\b|\bnumber\s+one\b/i, "No. 1"], [/नंबर\s*(१|1|वन)|सर्वोत्कृष्ट|सर्वश्रेष्ठ/, "a word that ranks you"],
  [/\b(best|top|finest|leading|most trusted)\s+([\w’'-]+\s+){0,3}(in|of)\s+(the\s+)?(city|town|area|country|india|(navi )?mumbai|pune|thane|nerul|vashi|maharashtra)\b/i, "a word that ranks you"],
  [/\b100\s*%\s*(result|success|selection|guarante|satisf|cure|safe|pass|job|placement)\w*/i, "100% results"], [/\b(miracle|magic(al)?)\s+(cure|result|remed)\w*|\bcures?\b(?!d)/i, "a promise of cure"], [/कायमचा इलाज|शर्तिया|जड़ से/, "a promise of cure"],
  [/\b(tobacco|cigarettes?|vapes?|hookah|sheesha|gutkha|pan masala|whisky|whiskey|vodka|rum shots|beer|liquor|alcohol)\b/i, "alcohol or tobacco"],
  [/\b(first copy|master copy|7a (quality|copy)|replica)\b/i, "copies of brands"], [/\b(5|five)[- ]?stars? (rated|rating)|rated \d(\.\d)?\s*(\/|out of)/i, "a rating"], [/\baward[- ]?winning\b/i, "an award"],
];
const NOT_IN: Partial<Record<TradeId, [RegExp, string][]>> = {
  classes: [[/\b(assured|guarantee\w*|sure[- ]?shot|confirmed?)\s*(\w+\s)?(success|admission|selection|marks|rank|result|job|placement|seat)\w*|\bguarantee\w*/i, "a promise of results"], [/\b(air|rank)\s*-?\s*\d+\b|\btoppers?\b|\b\d+\+?\s*(selections?|toppers|rankers)\b|\b(success|pass|selection) rate\b/i, "results and ranks"], [/\b(limited|only|last|few)\s+(\d+\s+)?seats?\b|\bhurry\b|\bseats? filling\b/i, "a hurry that may not be true"], [/हमखास|खात्रीशीर|गारंटी|गॅरंटी/, "a promise of results"], [/\b\d{2}(\.\d+)?\s*%/, "marks"]],
  salon: [[/\b(botox|fillers?|hair transplant|prp|thread lift|glutathione|iv drip|chemical peel|mesotherapy|liposuction)\b/i, "medical treatment"], [/\b(fair(er|ness)?|whiten\w*) (in|within)\b|\bbecome fair\w*/i, "a promise of fairer skin"], [/\bguarantee\w*/i, "guarantee"]],
  gym: [[/\b(lose|reduce|drop|gain|burn)\s+(up ?to\s+)?\d+\s*(kg|kgs|kilos?|inch\w*)/i, "a promise about weight"], [/\b(steroids?|sarms|fat burner injections?|reverse (diabetes|thyroid|pcos)|treats? (diabetes|thyroid|asthma|pcos|cancer))\b/i, "medical claims"], [/\bguarantee\w*/i, "guarantee"]],
  food: [[/\b(boosts? immunity|weight[- ]?loss|detox|burns? fat|good for (diabetes|sugar|bp))\b/i, "a health claim"]],
  home: [[/\bauthori[sz]ed\s+(\w+\s)?(service|dealer|cent(er|re)|partner)\w*/i, "authorised centre"], [/\b(house wiring|electrical wiring|gas (line|pipeline)|pest control)\b/i, "work that needs a permit"]],
};
/** The words that need changing, or null. What counts depends on the kind of business. */
export function claimIn(text: string, trade: TradeId = "clinic"): string | null {
  for (const [re, label] of trade === "clinic" ? CLAIMS : [...NOT_TRUE, ...(NOT_IN[trade] ?? [])]) { const m = re.exec(text); if (m) return `${m[0].trim()}` === label ? label : `${m[0].trim()}`; }
  return null;
}

// ---------- cleaning ----------

export const words = (v: unknown, max: number) => String(v ?? "").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
/** A name typed by a stranger, shown on someone else's screen or phone: nothing in it can turn into a link. */
export const personName = (v: unknown, max: number) => words(String(v ?? "").replace(/https?:|www\./gi, " ").replace(/[/\\@:#?=&%]/g, " ").replace(/[.。．](?=\S)/g, ". "), max);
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
export function orderOf(v: unknown, trade: TradeId = "clinic"): SectionId[] {
  const all = TRADE[trade].sections, mine = some(v, all), out = [...mine];
  all.forEach((x, i) => { if (!out.includes(x)) { const after = all.slice(0, i).reverse().find((y) => out.includes(y)); out.splice(after ? out.indexOf(after) + 1 : 0, 0, x); } });
  return out;
}

export const emptySite = (trade: TradeId = "clinic"): Site => ({
  trade, rich: null, sizes: { ask: tri(0, 0), steps: [] }, finder: { ask: tri(0, 0), ways: [] }, plan: { title: tri(0, 0), what: tri(0, 0), steps: [] }, heads: {}, name: tri(0, 0), kind: tri(0, 0), tagline: tri(0, 0), intro: tri(0, 0), world: trade === "clinic" ? "neem" : TRADE[trade].worlds[0], tone: 0, services: [], doctors: [], rates: [], ratesOn: "",
  hours: [[], [], [], [], [], [], []], notice: tri(0, 0), phone: "", whatsapp: "", address: tri(0, 0), landmark: tri(0, 0), map: "", clinicReg: "", ask: TRADE[trade].asks !== "", photo: "", batches: [], offers: [], praise: [], areas: [], fssai: "",
  logo: "", photos: [], letters: "", paint: "", corners: "soft", motion: "lively", opening: "side", clock: false, first: TRADE[trade].shows === "counter" ? "whatsapp" : "ask", langs: [...LANGS], order: [...TRADE[trade].sections], hidden: [], pays: [], good: [], spoken: [], faq: [], reviews: "", links: { instagram: "", facebook: "", youtube: "" },
});

/** Rebuilds a site from anything sent to us, keeping only known fields, plain words and sensible sizes. */
export function cleanSite(v: unknown): Site {
  const s = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  // No two items of a list share an id: a second one gets a new id below. Otherwise a price given for one would show on all of them.
  const arr = (x: unknown) => { const seen = new Set<unknown>(); return Array.isArray(x) ? (x as Record<string, unknown>[]).filter((y) => y && typeof y === "object").map((y) => { if (!y.id || !seen.has(y.id)) { seen.add(y.id); return y; } return { ...y, id: "" }; }) : []; };
  // The kind of business is chosen once, when applying. Records from before there were other kinds are clinics.
  const trade = tradeOf(s.trade), T = TRADE[trade], own = trade !== "clinic";
  const iso = (x: unknown) => (/^20\d\d-\d\d-\d\d$/.test(String(x)) ? String(x) : "");
  const money = (x: unknown) => { const n = typeof x === "number" ? x : x === null || x === "" || x === undefined ? NaN : Number(western(String(x)).replace(/[₹,\s]/g, "")); return Number.isFinite(n) && n >= 0 && n <= 9_999_999 ? Math.round(n) : null; };
  const any = (t: Tri) => Boolean(t.en || t.mr || t.hi), sub = (x: unknown) => (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
  const steps = arr(sub(s.sizes).steps).slice(0, 5).map((x) => tri(x, 30)).filter(any), scale = steps.length > 1 ? steps : [];
  return {
    rich: cleanRich(s.rich, trade), sizes: { ask: tri(sub(s.sizes).ask, 60), steps: scale },
    finder: { ask: tri(sub(s.finder).ask, 70), ways: arr(sub(s.finder).ways).slice(0, 8).map((x, i) => ({ id: id(x.id, i, "f"), text: tri(x.text, 50), note: tri(x.note, 200), picks: (Array.isArray(x.picks) ? x.picks : []).map(String).filter((y) => /^[a-z0-9]{1,12}$/.test(y)).slice(0, 8), room: ["bath", "bed", "living", "kitchen", "balcony", "roof"].includes(String(x.room)) ? String(x.room) : "" })).filter((x) => any(x.text)) },
    plan: { title: tri(sub(s.plan).title, 80), what: tri(sub(s.plan).what, 40), steps: arr(sub(s.plan).steps).slice(0, 8).map((x, i) => ({ id: id(x.id, i, "n"), text: tri(x.text, 90), before: Math.min(400, Math.max(0, Math.round(Number(x.before) || 0))) })).filter((x) => any(x.text)).sort((a, b) => b.before - a.before) },
    heads: Object.fromEntries(Object.entries(sub(s.heads)).filter(([k, v]) => ([...SECTIONS, "open"] as string[]).includes(k) && v && typeof v === "object").map(([k, v]): [string, Head] => [k, { h: tri((v as Head).h, 70), p: tri((v as Head).p, 180) }]).filter(([, v]) => any(v.h) || any(v.p))) as Partial<Record<HeadId, Head>>,
    trade, name: tri(s.name, 70), kind: tri(s.kind, 60), tagline: tri(s.tagline, 110), intro: tri(s.intro, 420),
    world: (T.worlds as readonly string[]).includes(String(s.world)) ? (s.world as Site["world"]) : own ? T.worlds[0] : "neem",
    tone: s.tone === 1 ? 1 : 0,
    services: arr(s.services).slice(0, 12).map((x, i): Service => ({ id: id(x.id, i, "s"), icon: T.icons.includes(x.icon as Service["icon"]) ? (x.icon as Service["icon"]) : T.icons[0], title: tri(x.title, 60), line: tri(x.line, 150) })),
    doctors: arr(s.doctors).slice(0, 12).map((x, i): Doctor => ({ id: id(x.id, i, "d"), name: tri(x.name, 70), role: tri(x.role, 70), quals: words(x.quals, 120), reg: words(x.reg, 40), council: words(x.council, 70), photo: file(x.photo) })),
    rates: arr(s.rates).slice(0, own ? 200 : 150).map((x, i): Rate => {
      const more: Partial<Rate> = {}, g = tri(x.group, 40), ln = tri(x.line, 110), mins = Math.round(Number(x.mins));
      if (own) {
        if (g.en || g.mr || g.hi) more.group = g;
        if (ln.en || ln.mr || ln.hi) more.line = ln;
        if (mins >= 5 && mins <= 720 && ["salon", "home", "other"].includes(trade)) more.mins = mins;
        if (trade === "food" && ["veg", "nonveg", "egg"].includes(String(x.mark))) more.mark = x.mark as Rate["mark"];
        if (file(x.photo)) more.photo = file(x.photo);
        if (x.out === true) more.out = true;
      }
      if (scale.length && Array.isArray(x.at)) { const l = scale.map((_, j) => money((x.at as unknown[])[j])); if (l.filter((n) => n !== null).length > 1) more.at = l; }
      return { id: id(x.id, i, "r"), name: tri(x.name, 90), price: money(x.price), ...(x.from === true ? { from: true } : {}), ...(x.check === true ? { check: true } : {}), ...more };
    }),
    batches: T.sections.includes("batches") ? arr(s.batches).slice(0, 40).map((x, i): Batch => ({ id: id(x.id, i, "b"), name: tri(x.name, 60), who: tri(x.who, 70), days: [...new Set((Array.isArray(x.days) ? x.days : []).map(Number))].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).sort(), from: time(x.from) ?? "", to: time(x.to) ?? "", fee: money(x.fee), per: oneOf(x.per, PERS), ...(x.check === true ? { check: true } : {}), ...(x.full === true ? { full: true } : {}) })) : [],
    offers: T.selling && T.sections.includes("offers") ? arr(s.offers).slice(0, 4).map((x, i) => ({ id: id(x.id, i, "o"), text: tri(x.text, 120), till: iso(x.till) })) : [],
    praise: T.selling ? arr(s.praise).slice(0, 8).map((x, i) => ({ id: id(x.id, i, "w"), by: words(x.by, 40), text: words(x.text, 300), when: words(x.when, 30), ok: x.ok === true })) : [],
    areas: T.sections.includes("areas") ? arr(s.areas).slice(0, 24).map((x, i) => ({ id: id(x.id, i, "a"), name: tri(x.name, 40) })) : [],
    fssai: trade === "food" ? western(String(s.fssai ?? "")).replace(/\D/g, "").slice(0, 14) : "",
    ratesOn: /^\d{4}-\d\d-\d\d$/.test(String(s.ratesOn)) ? String(s.ratesOn) : "",
    hours: Array.from({ length: 7 }, (_, i) => slots(Array.isArray(s.hours) ? s.hours[i] : [])),
    notice: tri(s.notice, 160),
    phone: phoneNumber(s.phone), whatsapp: phoneNumber(s.whatsapp),
    address: tri(s.address, 220), landmark: tri(s.landmark, 120), map: mapLink(s.map), clinicReg: words(s.clinicReg, 60),
    ask: T.asks !== "" && s.ask !== false,
    photo: file(s.photo), logo: file(s.logo),
    photos: arr(s.photos).filter((x) => file(x.file)).slice(0, 12).map((x, i) => ({ id: id(x.id, i, "p"), file: file(x.file), caption: tri(x.caption, 90) })),
    letters: oneOf(s.letters, LETTERS), paint: oneOf(s.paint, PAINTS), corners: s.corners === "square" ? "square" : "soft", motion: oneOf(s.motion, MOTIONS), opening: oneOf(s.opening, OPENINGS), clock: s.clock === true, first: oneOf(s.first, FIRSTS),
    langs: some(s.langs, LANGS).length ? some(s.langs, LANGS) : [...LANGS], order: orderOf(s.order, trade), hidden: some(s.hidden, SECTIONS).filter((x) => !ALWAYS.includes(x)),
    pays: some(s.pays, PAYS), good: some(s.good, GOOD).filter((x) => T.good.includes(x)), spoken: some(s.spoken, SPOKEN), faq: arr(s.faq).slice(0, 10).map((x, i) => ({ id: id(x.id, i, "q"), q: tri(x.q, 120), a: tri(x.a, 400) })),
    reviews: reviewLink(s.reviews), links: { instagram: socialLink.instagram((s.links as Record<string, unknown>)?.instagram), facebook: socialLink.facebook((s.links as Record<string, unknown>)?.facebook), youtube: socialLink.youtube((s.links as Record<string, unknown>)?.youtube) },
  };
}

// ---------- is it ready? ----------

export type Finding = { where: "words" | "services" | "doctors" | "rates" | "hours" | "contact" | "photos" | "good" | "batches" | "offers" | "praise" | "areas" | "heads"; text: string; must: boolean };
const NAMES = { en: "English", mr: "Marathi", hi: "Hindi" };

const WHY: Partial<Record<TradeId, string>> = { classes: "India’s coaching rules of 2024 don’t allow promises of results, ranks or a false hurry.", salon: "Medical treatment and promises about skin don’t belong on a salon’s page.", gym: "Promises about weight or illness aren’t allowed.", food: "Food may not be sold with health claims or alcohol." };
/** What a clinic still has to fix before sending its site for approval. `must` items stop it, the rest are advice. */
export function findings(s: Site): Finding[] {
  const out: Finding[] = [];
  const add = (where: Finding["where"], text: string, must = true) => out.push({ where, text, must });
  const missing = (t: Tri) => s.langs.filter((l) => !t[l]).map((l) => NAMES[l]).join(" and ");
  const T = TRADE[s.trade], clinic = s.trade === "clinic", one = T.one;
  for (const [k, label] of [["name", clinic ? "clinic's name" : "name of the business"], ["kind", clinic ? "kind of clinic" : "kind of business"], ["tagline", "headline"], ["intro", "introduction"]] as const) if (missing(s[k])) add("words", `The ${label} is missing in ${missing(s[k])}.`);
  if (!s.name.en) { if (!s.langs.includes("en")) add("words", "Write the name in English letters too. Emails and Google need it."); }
  if (clinic) {
    if (!s.services.length) add("services", "Add at least one service.");
    if (!s.doctors.length) add("doctors", "Add at least one doctor, with qualifications and registration number.");
    s.doctors.forEach((d) => { const n = d.name.en || "A doctor"; if (!d.quals) add("doctors", `${n}: add the qualifications.`); if (!d.reg) add("doctors", `${n}: add the medical council registration number.`); });
  } else {
    if (!s.rates.length && !s.services.length && !s.batches.length) add(T.sections.includes("batches") ? "batches" : "rates", T.sections.includes("batches") ? "Add at least one batch, with its days and times." : `Add at least one ${T.listOne}.`);
    if (T.sections.includes("services") && !s.services.length) add("services", "Add a few lines on what you do. Visitors read that first.", false);
    if (s.trade === "food") {
      if (s.fssai.length !== 14) add("contact", "Add your FSSAI licence or registration number. It has 14 digits, and every food business needs one, a home kitchen too.");
      const bare = s.rates.filter((r) => !r.mark).length;
      if (bare) add("rates", `Mark ${bare} ${bare === 1 ? "item" : "items"} as veg, egg or non-veg.`);
    }
    if (s.trade === "home" && !s.areas.length) add("areas", "Add the places you go to, so nobody calls from too far away.", false);
    s.batches.forEach((b) => { const n = b.name.en || b.name.mr || b.name.hi || "A batch"; if (missing(b.name)) add("batches", `${n}: the name is missing in ${missing(b.name)}.`); if (!b.days.length || !b.from || !b.to || b.from >= b.to) add("batches", `${n}: add its days, and when it starts and ends.`); });
    const fees = s.batches.filter((b) => b.check).length;
    if (fees) add("batches", `Compare ${fees} ${fees === 1 ? "fee" : "fees"} with your own list and tick ${fees === 1 ? "it" : "them"}.`);
    s.offers.forEach((o) => { const n = o.text.en || o.text.mr || o.text.hi || "An offer"; if (missing(o.text)) add("offers", `“${n}”: missing in ${missing(o.text)}.`); if (!o.till) add("offers", `“${n}”: add its last day. It leaves the page by itself after that.`); });
    s.praise.forEach((x) => { if (!x.by || !x.text) add("praise", "Each customer’s words need a name and what they said."); else if (!x.ok) add("praise", `${x.by}: tick that they said this and agreed to be shown.`); });
    s.areas.forEach((x) => { if (missing(x.name)) add("areas", `${x.name.en || x.name.mr || x.name.hi || "A place"}: the name is missing in ${missing(x.name)}.`); });
    s.services.forEach((x) => { if (missing(x.title)) add("services", `${x.title.en || "A service"}: the name is missing in ${missing(x.title)}.`); });
  }
  s.doctors.forEach((d) => { if (missing(d.name)) add("doctors", `${d.name.en || `A ${T.staffOne}`}: the name is missing in ${missing(d.name)}.`); });
  if (!s.hours.some((h) => h.length) && !s.batches.some((b) => b.days.length)) add("hours", "Add the days and hours you are open.");
  if (!s.phone) add("contact", `Add a phone number that ${T.people} can call.`);
  if (s.trade === "home" || s.trade === "food" ? !(s.address.en || s.address.mr || s.address.hi) : missing(s.address)) add("contact", missing(s.address) ? `The address is missing in ${missing(s.address)}.` : "Add the address.");
  const check = s.rates.filter((r) => r.check).length;
  if (check) add("rates", `Compare ${check} ${check === 1 ? "rate" : "rates"} with your own list and tick ${check === 1 ? "it" : "them"}.`);
  s.rates.forEach((r) => { if (clinic && r.price === null && !r.check) add("rates", `${r.name.en || "A rate"}: add the price.`); if (missing(r.name)) add("rates", `${r.name.en || r.name.mr || r.name.hi || "A rate"}: the name is missing in ${missing(r.name)}.`); });
  // "Tank cleaning" for 500 litres and again for 1000 litres is a proper list: only rows that read the same all through are a slip.
  const row = (r: Rate) => [r.name.en, r.line?.en, r.group?.en, r.mins].join("|").toLowerCase(), twice = s.rates.find((r, i) => r.name.en && s.rates.some((x, j) => j > i && row(x) === row(r)));
  if (twice) add("rates", `“${twice.name.en}” is in the list twice. Rename or remove one.`);
  if (clinic && !s.rates.length) add("rates", "You have no rate list yet. Patients look for it, and the new Maharashtra bill asks for one once it is in force.", false);
  if (!s.map && s.trade !== "home") add("contact", `Add your Google Maps link so ${T.people} can find the door.`, false);
  if (s.rich) for (const x of oldTimes(s)) add("heads", `The heading “${s.heads.timings!.h.en}” says ${x}, but your hours don’t. Please check it.`, false);
  s.faq.forEach((f) => { const n = f.q.en || f.q.mr || f.q.hi || "A question"; if (missing(f.q) || missing(f.a)) add("good", `“${n}”: the question or its answer is missing in ${missing(f.q) || missing(f.a)}.`); });
  if (!s.photo && !s.photos.length) add("photos", clinic ? "Add a photo or two of the front door and the waiting room. Patients like to know the place." : `Add a few photos. A ${one} with its own photos gets asked more.`, false);
  if (s.opening === "photo" && !s.photo) add("photos", "Your opening is set to show your photo, but there is no main photo yet. The drawing is shown until then.", false);
  const texts: [Finding["where"], Tri][] = [["words", s.name], ["words", s.kind], ["words", s.tagline], ["words", s.intro], ["words", s.notice], ...s.services.flatMap((x) => [["services", x.title], ["services", x.line]] as [Finding["where"], Tri][]), ...s.doctors.map((d) => ["doctors", d.role] as [Finding["where"], Tri]), ...s.rates.flatMap((r) => [["rates", r.name], ...(r.line ? [["rates", r.line]] : [])] as [Finding["where"], Tri][]), ...s.batches.flatMap((x) => [["batches", x.name], ["batches", x.who]] as [Finding["where"], Tri][]), ...s.offers.map((x) => ["offers", x.text] as [Finding["where"], Tri]), ...[s.sizes.ask, ...s.sizes.steps].map((x) => ["rates", x] as [Finding["where"], Tri]), ...[s.finder.ask, ...s.finder.ways.flatMap((x) => [x.text, x.note]), s.plan.title, ...s.plan.steps.map((x) => x.text), ...Object.values(s.heads).flatMap((x) => [x.h, x.p])].map((x) => ["words", x] as [Finding["where"], Tri]), ...s.praise.map((x) => ["praise", { en: x.text, mr: "", hi: "" }] as [Finding["where"], Tri]), ...s.faq.flatMap((f) => [["good", f.q], ["good", f.a]] as [Finding["where"], Tri][]), ...s.photos.map((x) => ["photos", x.caption] as [Finding["where"], Tri])];
  const seen = new Set<string>();
  for (const [w, t] of texts) for (const l of LANGS) { const c = claimIn(t[l], s.trade); if (c && !seen.has(w + c)) { seen.add(w + c); add(w, `${clinic ? `Reword “${c}”. Medical advertising rules don't allow praise, promises or offers.` : `Change “${c}”. ${WHY[s.trade] ?? "It can mislead people, or it needs proof or a licence."}`}`); } }
  return out;
}

/** Times and closed days in the heading over the hours that the hours themselves no longer have. */
export function oldTimes(s: Site): string[] {
  const t = s.heads.timings ? `${s.heads.timings.h.en}. ${s.heads.timings.p.en}` : "", out: string[] = [];
  if (!t || !s.hours.some((h) => h.length)) return out;
  const have = new Set(s.hours.flat().flat().map((x) => `${+x.slice(0, 2) % 12 || 12}:${x.slice(3)}`));
  for (const m of t.matchAll(/\b(\d{1,2})(?::(\d\d))?\s*(am|pm|noon)?\b/gi)) if ((m[2] || m[3] || /\b(to|till|until|from|open)\s*$/i.test(t.slice(0, m.index))) && +m[1] <= 24 && !have.has(`${+m[1] % 12 || 12}:${m[2] ?? "00"}`)) out.push(m[0].trim());
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  for (const m of t.matchAll(/closed (?:on )?((?:sun|mon|tues|wednes|thurs|fri|satur)day)/gi)) { const d = days.findIndex((x) => x.toLowerCase() === m[1].toLowerCase()); if (s.hours[d]?.length) out.push(`closed ${days[d]}`); }
  return out;
}
/** A heading with its times, numbers and days taken out, so that "Open 11 to 8" and "Open 11 to 9" count as the same words. */
const bare = (x: string) => x.replace(/[\d०-९:.,]+/g, "").replace(/\b(am|pm|noon|(sun|mon|tues|wednes|thurs|fri|satur)days?)\b/gi, "").replace(/(रविवार|सोमवार|मंगळवार|मंगलवार|बुधवार|गुरुवार|गुरूवार|शुक्रवार|शनिवार)/g, "").replace(/\s+/g, " ").trim();

/** Changes that can go live without a new approval: prices, hours, batches, a notice, plain facts from the fixed lists, and how the site looks.
    A new photo, new wording, an offer or a customer's words are looked at first. */
export function onlyFactsChanged(a: Site, b: Site) {
  const rest = (s: Site) => { const { rates: _r, ratesOn: _o, hours: _h, notice: _n, ask: _a, world: _w, tone: _t, letters: _l, paint: _p, corners: _c, motion: _m, opening: _op, clock: _cl, first: _f, langs: _la, order: _or, hidden: _hi, pays: _pa, good: _g, spoken: _sp, batches: _b, areas: _ar, rich: _ri, heads, ...x } = s; return JSON.stringify([x, Object.entries(heads).sort(([p], [q]) => (p < q ? -1 : 1)).map(([k, v]) => [k, ...[v!.h, v!.p].flatMap((t) => [t.en, t.mr, t.hi].map(bare))])]); };
  const had = new Set(a.rates.map((r) => r.photo));
  return rest(a) === rest(b) && b.rates.every((r) => !r.photo || had.has(r.photo));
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
