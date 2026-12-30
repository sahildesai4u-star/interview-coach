import { addressOf } from "../src/lib/config.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { base32, codeAt, matchStep, paperCodes, unbase32 } from "../src/lib/totp.ts";
import { googleUrl, readLink, weekFrom } from "../src/lib/maps-link.ts";
import { fill, timeIn, WA } from "../src/lib/wa-words.ts";
import { clinicPressed, clinicTyped, newRequest, patientPressed, patientTyped } from "../src/lib/wa-flow.ts";
import { render, subjectOf } from "../src/lib/letters.ts";
import { toClinic, toProveo } from "../src/lib/notices.ts";
import { cleanSite, emptySite, findings, onlyFactsChanged, reviewLink, socialLink } from "../src/lib/rules.ts";
import { SAMPLES } from "../src/lib/samples.ts";
import { PAINTS, WORLDS, type Clinic, type Interest, type Enquiry, type Site } from "../src/lib/types.ts";
import { apart, vars } from "../src/lib/worlds.ts";

test("authenticator codes match RFC 6238", () => {
  const s = Buffer.from("12345678901234567890");
  for (const [t, c] of [[59, "287082"], [1111111109, "081804"], [1234567890, "005924"], [2000000000, "279037"]] as const) assert.equal(codeAt(s, Math.floor(t / 30)), c);
  assert.deepEqual(unbase32(base32(s)), s);
  assert.equal(matchStep(s, "287082", 59_000, 0), 1); assert.equal(matchStep(s, "287082", 59_000, 1), null, "a used code is refused"); assert.equal(matchStep(s, "287082", 200_000, 0), null);
  assert.equal(new Set(paperCodes()).size, 8);
});

test("only Google's own map links are followed", () => {
  for (const x of ["https://maps.app.goo.gl/AbC123", "https://www.google.com/maps/place/X", "https://goo.gl/maps/x", "https://g.page/x", "maps.app.goo.gl/AbC", "See us: https://maps.app.goo.gl/AbC123"]) assert.ok(googleUrl(x), x);
  for (const x of ["http://maps.app.goo.gl/x", "https://goo.gl/x", "https://google.com.evil.in/maps", "https://evil.in/?https://google.com", "https://user@google.com/maps", "https://google.com:8443/maps", "https://169.254.169.254/", "https://sites.google.com/x", "javascript:alert(1)", ""]) assert.equal(googleUrl(x), null, x);
  const s = readLink(new URL("https://www.google.com/maps/place/Sample+Clinic/@19.0331,73.0297,17z/data=!3m1!4b1!4m6!3m5!1s0x3be7c1:0x5f3759df12345678!8m2!3d19.0333!4d73.0299!16s"))!;
  assert.equal(s.name, "Sample Clinic"); assert.deepEqual(s.at, { lat: 19.0333, lng: 73.0299 }); assert.equal(s.cid, BigInt("0x5f3759df12345678").toString());
  assert.equal(readLink(new URL("https://www.google.com/maps/place/?q=place_id:ChIJN1t_tDeuEmsRUsoyG83frY4"))!.place, "ChIJN1t_tDeuEmsRUsoyG83frY4");
  assert.equal(readLink(new URL("https://maps.google.com/?cid=1234567890123"))!.cid, "1234567890123");
  assert.equal(readLink(new URL("https://www.google.com/maps/@19.03,73.02,15z")), null);
  const w = weekFrom([{ open: { day: 1, hour: 17, minute: 30 }, close: { day: 1, hour: 21, minute: 0 } }, { open: { day: 1, hour: 9 }, close: { day: 1, hour: 13 } }])!;
  assert.deepEqual(w[1], [["09:00", "13:00"], ["17:30", "21:00"]]); assert.deepEqual(w[0], []); assert.equal(weekFrom([{ open: { day: 0, hour: 0 } }])!.length, 7);
});

test("times that a clinic types", () => {
  for (const [a, b] of [["6:30 pm", "18:30"], ["6.30", "18:30"], ["10", "10:00"], ["18:30", "18:30"], ["9 am", "09:00"], ["सायं. 6:30", "18:30"], ["१०:३०", "10:30"], ["12 pm", "12:00"], ["come at 7", "19:00"], ["630pm", "18:30"]]) assert.equal(timeIn(a), b, a);
  for (const x of ["ok", "between 6 and 7", "25:00", "98200 12345", "she has fever 102", "fever since 3 days", "tomorrow at 6", "102", ""]) assert.equal(timeIn(x), null, x);
});

const now = Date.parse("2026-12-28T04:30:00Z");
const site: Site = { ...SAMPLES.sunrise };
const c = { id: "5a11d0000000000000000001", slug: "sunrise-family", trade: "clinic", status: "review", dueBy: now, submittedAt: now, mails: [], log: [], email: "a@example.com", draft: site, live: site, apply: { clinic: "Sunrise Family Clinic", doctor: "Dr. Asha", kind: "", area: "Nerul", phone: "+910000000001", role: "Doctor" }, wa: { number: "+910000000001", on: true, lang: "en", askedAt: 1, yesAt: 1, failedAt: null }, bill: { charges: [], priceInr: 999 }, trialEndsAt: now } as unknown as Clinic;
const e: Enquiry = { id: "e1", at: now, name: "Meera", phone: "+910000000011", day: "2026-12-29", time: "10:30", done: false, wa: true, lang: "mr", answer: "none", offer: null, picking: false, answeredAt: null, told: null };
test("the WhatsApp exchange", () => {
  const r = newRequest(c, e); assert.equal(r.buttons!.length, 3); assert.match(fill(r.kind, r.lang, r.vars), /Meera has asked for Tuesday, 29 December at 10:30 am/);
  const ok = clinicPressed(c, e, "ok", now)!; assert.equal(ok.e.answer, "confirmed"); const p = ok.out.find((o) => o.to === "patient")!; assert.equal(p.kind, "confirmed"); assert.equal(p.lang, "mr");
  assert.equal(clinicPressed(c, ok.e, "ok", now)!.out[0].kind, "late", "a second press changes nothing");
  const pick = clinicPressed(c, e, "other", now)!; assert.equal(pick.e.picking, true); assert.ok(pick.out[0].buttons!.length >= 1);
  const typed = clinicTyped(c, [pick.e], "6:30 pm", now) as { e: Enquiry }; assert.equal(typed.e.offer!.time, "18:30"); assert.equal(typed.e.answer, "offered");
  const late = Date.parse("2026-12-28T16:40:00Z"), eve = clinicTyped(c, [pick.e], "11:30 am", late) as { e: Enquiry | null };
  assert.equal(eve.e?.offer?.time, "11:30", "late in the evening, a morning time still means the day that was asked for");
  assert.equal((clinicTyped(c, [{ ...pick.e, day: "2026-12-28" }], "11:30 am", late) as { e: Enquiry | null }).e, null, "a time that has gone by today is asked again");
  const yes = patientPressed(c, typed.e, "yes", now)!; assert.equal(yes.e.answer, "confirmed"); assert.equal(yes.out.some((o) => o.to === "clinic" && o.kind === "yes"), true);
  const no = patientPressed(c, typed.e, "no", now)!; assert.equal(no.e.answer, "declined");
  const call = clinicPressed(c, { ...e, wa: false }, "ok", now)!; assert.equal(call.out.some((o) => o.to === "patient"), false, "someone who chose a call gets no message");
});
test("nobody's own words are passed on", () => {
  const secret = "I have a rash since Monday";
  const a = clinicTyped(c, [e], secret, now), b = patientTyped(c, e);
  assert.ok(!JSON.stringify(a.out).includes("rash")); assert.ok(!JSON.stringify(b).includes("rash"));
  for (const k of Object.keys(WA) as (keyof typeof WA)[]) for (const [i, l] of (["en", "mr", "hi"] as const).entries()) {
    const t = WA[k].body[i]; for (const n of (WA[k].body[0].match(/\{\d\}/g) || [])) assert.ok(t.includes(n), `${k} ${l} ${n}`);
    if (WA[k].template) { assert.equal(WA[k].template!.example.length, new Set(WA[k].body[0].match(/\{\d\}/g)).size, k); assert.ok(t.length < 1024); }
    for (const b of WA[k].buttons || []) assert.ok(b[i].length <= 25, `${k}: ${b[i]}`);
  }
});

test("emails", () => {
  const { interest: a1, domainBad: b1, ...clinic } = toClinic, { interest: a2, domainBad: b2, ...proveo } = toProveo;
  const lead = { id: "5a11d00000000000000000ff", at: now, trade: "salon", kind: "", name: "<img src=x>", business: "<img src=x>", area: "Nerul", email: "a@example.com", phone: "", when: "now", note: "<b>look</b>", done: false, clinic: "", mails: [] } as Interest;
  for (const f of [a1, a2]) { const m = render(f(lead), { base: "https://x", support: "support@proveo.in" }); assert.ok(!m.html.includes("<img") && !m.html.includes("<b>look")); }
  const all = [...Object.values(clinic), ...Object.values(proveo)] as unknown as ((c: Clinic, ...x: string[]) => Parameters<typeof render>[0])[];
  assert.ok(all.length >= 24);
  const evil = { ...c, draft: { ...site, name: { ...site.name, en: '<img src=x onerror="1">' } } } as Clinic;
  for (const f of all) { const l = f(evil, "Please <b>look</b>", "whatsapp"), m = render(l, { base: "https://x", support: "support@proveo.in" }); assert.ok(!m.html.includes("<img"), subjectOf(l)); assert.ok(!m.html.includes("<b>look")); assert.match(m.subject, /\[PS-5A11D0\]$/); assert.ok(m.text.length > 40); assert.ok(!/undefined|\[object|—|–/.test(m.html + m.text), subjectOf(l)); }
  // A domain is only ever a clean name, but what stands in its settings may be anything.
  const d = { name: "rashmi.in", code: "k", addedAt: now, provenAt: now, readyAt: now, onAt: now, badAt: now, checkedAt: now, lines: [{ key: "www" as const, ok: false, say: "www.rashmi.in still points to <img src=x>." }] };
  for (const l of [b1(evil, d), b2(evil, d), b2(evil, { ...d, lines: [{ ...d.lines[0], ok: true }] }), toProveo.deleted({ ...evil, domain: d }), toProveo.domainReady(evil, "shop.rashmi.in", true)]) { const m = render(l, { base: "https://x", support: "support@proveo.in" }); assert.ok(!m.html.includes("<img") && !/undefined|\[object|—|–/.test(m.html + m.text), subjectOf(l)); }
  assert.match(render(toProveo.domainReady(c, "rashmi.in"), { base: "https://x", support: "s" }).text, /type rashmi\.in\. Netlify adds www\.rashmi\.in/);
  assert.equal(toClinic.on({ ...c, trialEndsAt: now, domain: d }).address, addressOf(c.slug)); assert.equal(toClinic.on({ ...c, trialEndsAt: now, domain: { ...d, badAt: null } }).address, "rashmi.in");
});

test("what goes live at once and what waits", () => {
  const live = cleanSite(SAMPLES.sunrise), ch = (x: Partial<Site>) => onlyFactsChanged(live, cleanSite({ ...live, ...x }));
  assert.ok(ch({ world: "mor", paint: "jamun", letters: "kalam", motion: "calm", opening: "middle", corners: "square", order: ["rates", ...live.order.filter((y) => y !== "rates")], hidden: ["faq"], langs: ["mr"], good: ["lift"], pays: ["cash"], first: "call" }));
  assert.ok(!ch({ photos: [{ id: "a", file: "a".repeat(24), caption: { en: "", mr: "", hi: "" } }] })); assert.ok(!ch({ faq: [] })); assert.ok(!ch({ phone: "+919800000000" })); assert.ok(!ch({ links: { instagram: "https://www.instagram.com/x", facebook: "", youtube: "" } }));
});
test("odd input is cleaned", () => {
  const s = cleanSite({ ...emptySite(), world: "x", paint: "red;}", letters: "comic", order: ["find", "find", "hack"], hidden: ["doctors", "find", "rates"], langs: [], motion: 4, photos: [{ file: "../../etc" }], links: { instagram: "https://evil.in/instagram.com" }, reviews: "https://evil.in" });
  assert.equal(s.paint, ""); assert.equal(s.letters, ""); assert.equal(s.order.length, 9); assert.ok(!s.hidden.includes("doctors") && !s.hidden.includes("find")); assert.ok(s.langs.length >= 1); assert.equal(s.photos.length, 0); assert.equal(s.links.instagram, ""); assert.equal(s.reviews, "");
  assert.ok(reviewLink("https://g.page/r/abc/review")); assert.equal(socialLink.facebook("javascript:1"), "");
  assert.ok(findings(cleanSite({ ...SAMPLES.sunrise, faq: [{ id: "a", q: { en: "Are you the best clinic?", mr: "x", hi: "x" }, a: { en: "Yes, 100% cure", mr: "x", hi: "x" } }] })).some((f) => f.must));
});

test("a line of words from the AI becomes only the words we know", async () => {
  const { keysIn } = await import("../src/lib/facts.ts");
  assert.deepEqual(keysIn("parking, wheelchair; best in town", ["parking", "lift", "wheelchair"]), ["parking", "wheelchair"]);
  assert.deepEqual(keysIn(["upi", 3], ["cash", "upi"]), ["upi"]);
  assert.deepEqual(keysIn(null, ["cash"]), []);
});

test("the main button can be seen on every design's sky, in every colour", () => {
  for (const w of WORLDS) for (const tone of [0, 1] as const) for (const paint of PAINTS) {
    const v = vars(w, tone, { paint, letters: "" }) as Record<string, string>;
    assert.ok(Math.min(apart(v["--hbtn"], v["--sky1"]), apart(v["--hbtn"], v["--sky2"])) >= 3, `${w} ${tone} ${paint} button on sky`);
    assert.ok(apart(v["--hbtn"], v["--hbtnink"]) >= 4.5, `${w} ${tone} ${paint} words on button`);
  }
});

test("templates keep to Meta's rules on gaps and button length", () => {
  for (const [k, d] of Object.entries(WA)) if (d.template) {
    for (const b of d.body) {
      assert.ok(!/^\{\d\}|\{\d\}$/.test(b.trim()), `${k}: no gap at the start or end: ${b}`);
      for (const between of b.split(/\{\d\}/).slice(1, -1)) assert.match(between, /[\p{L}\p{M}]/u, `${k}: a word between two gaps: ${b}`);
      assert.equal(new Set(b.match(/\{\d\}/g)).size, d.template.example.length, `${k}: one example for each gap`);
    }
    for (const row of d.buttons || []) for (const t of row) assert.ok([...t].length <= 25, `${k}: ${t}`);
  }
});
