import test from "node:test";
import assert from "node:assert/strict";
import { claimIn, cleanSite, emptySite, findings, mapLink, onlyFactsChanged, openState, phoneNumber, slugify, slugProblem, personName } from "../src/lib/rules.ts";

test("addresses", () => {
  assert.equal(slugify("Dr. Joshi's Children’s Clinic, Airoli"), "dr-joshis-childrens-clinic-airol");
  assert.equal(slugProblem("sunrise-clinic"), null);
  assert.equal(slugProblem("prabha-clinic"), null);
  for (const bad of ["www", "studio", "mail", "api", "clinics", "abc", "a--b1", "-abcd", "12345", "xn--abc", "apollo-vashi", "sbi-bank-kyc", "proveo-pay", "Sun"]) assert.ok(slugProblem(bad), bad);
});
test("promises and praise are caught in three languages, ordinary words are not", () => {
  for (const bad of ["The best dentist in Vashi", "No. 1 clinic", "100% results", "Guaranteed relief", "We cure diabetes", "20% off", "Free check-up", "सर्वोत्तम दवाखाना", "शर्तिया इलाज", "सबसे अच्छे डॉक्टर", "Happy patients"]) assert.ok(claimIn(bad), bad);
  for (const ok of ["Fever, cough and cold", "On the top floor", "Best time to call is 10 am", "Skin care", "ताप, सर्दी आणि खोकला", "Secure parking", "We offer vaccination", "बुखार और खाँसी"]) assert.equal(claimIn(ok), null, ok);
});
test("cleaning drops code, unknown fields and bad values", () => {
  const s = cleanSite({ name: { en: "<script>x</script> A\u202e" }, evil: 1, world: "nope", rates: [{ name: { en: "X" }, price: "₹1,500" }, { name: { en: "Y" }, price: "abc" }, { name: { en: "Z" }, price: "" }], hours: [[["10:00", "09:00"]], [["17:00", "21:00"], ["09:30", "13:00"]]], map: "https://evil.com/maps", photo: "../x" });
  assert.equal(s.name.en, "script x /script A");
  assert.equal(s.world, "neem");
  assert.deepEqual(s.rates.map((r) => r.price), [1500, null, null]);
  assert.deepEqual(s.hours[0], []);
  assert.deepEqual(s.hours[1], [["09:30", "13:00"], ["17:00", "21:00"]]);
  assert.equal(s.map, ""); assert.equal(s.photo, ""); assert.ok(!("evil" in s));
});
test("maps and phones", () => {
  assert.ok(mapLink("https://maps.app.goo.gl/AbC123"));
  assert.equal(mapLink("https://google.com.evil.in/maps/x"), "");
  assert.equal(mapLink("javascript:alert(1)"), "");
  assert.equal(phoneNumber("+91 98200 12345"), "+919820012345");
  assert.equal(phoneNumber("098200-12345"), "+919820012345");
  assert.equal(phoneNumber("९८२००१२३४५"), "+919820012345");
  assert.equal(phoneNumber("9198200123"), "+919198200123");
  assert.equal(phoneNumber("12"), "");
});
test("rates, hours and notices go live at once, words wait for approval", () => {
  const a = emptySite();
  assert.ok(onlyFactsChanged(a, { ...a, notice: { en: "Closed today", mr: "", hi: "" }, hours: a.hours.map(() => [["09:00", "10:00"]]) }));
  assert.ok(!onlyFactsChanged(a, { ...a, phone: "+919820012345" }));
});
test("an empty site isn't ready", () => assert.ok(findings(emptySite()).filter((f) => f.must).length > 6));
test("open now, in India time", () => {
  const h = [[], [["09:30", "13:00"], ["17:30", "21:00"]], [["17:30", "21:00"]], [], [], [], []] as [string, string][][];
  const at = (s: string) => Date.parse(`${s}+05:30`); // 28 Dec 2026 is a Monday
  assert.deepEqual(openState(h, at("2026-12-28T10:00")), { open: true, until: "13:00" });
  assert.deepEqual(openState(h, at("2026-12-28T14:00")), { open: false, day: 1, inDays: 0, at: "17:30" });
  assert.deepEqual(openState(h, at("2026-12-28T21:00")), { open: false, day: 2, inDays: 1, at: "17:30" });
  assert.deepEqual(openState(h, at("2026-12-29T22:00")), { open: false, day: 1, inDays: 6, at: "09:30" });
  assert.deepEqual(openState([[], [], [], [], [], [], []], at("2026-12-29T22:00")), { open: false, day: null });
});

test("a stranger's name can't carry a link", () => {
  assert.equal(personName("Dr. Asha O'Brien-Rao", 60), "Dr. Asha O'Brien-Rao");
  assert.equal(personName("आशा नमुना", 60), "आशा नमुना");
  for (const x of ["see evil.example/x", "https://evil.example", "www.evil.example", "me@evil.example"]) assert.ok(!/\w\.\w|[/@:]/.test(personName(x, 60)), x);
});
