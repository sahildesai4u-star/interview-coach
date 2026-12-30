import test from "node:test";
import assert from "node:assert/strict";
import { allRight, asText, boxOf, inspect, needs, proven, readAnswer, readDomain, rootOf, type Ask } from "../src/lib/domain-rules.ts";
import { famous } from "../src/lib/rules.ts";

const r = (s: string, practice = false) => { const x = readDomain(s, { root: "proveo.in", practice, famous }); return "error" in x ? `! ${x.error}` : x.name; };
test("whatever people paste becomes one clean name", () => {
  for (const s of ["rashmisalon.in", " RashmiSalon.IN ", "https://www.rashmisalon.in/contact?x=1", "www.rashmisalon.in", "rashmisalon.in.", "http://rashmisalon.in:80"]) assert.equal(r(s), "rashmisalon.in", s);
  assert.equal(r("shop.rashmisalon.co.in"), "shop.rashmisalon.co.in");
  assert.match(r("सलोन.भारत"), /^xn--.*\.xn--/);
});
test("names that can't be a customer's own are refused with a reason", () => {
  const no: [string, RegExp][] = [["", /Type your domain/], ["rashmisalon", /ending is missing/], ["a b.in", /doesn’t look/], ["info@rashmi.in", /email address/], ["75.2.60.5", /number/], ["0x7f.1", /number/], ["proveo.in", /given out by Proveo/], ["PROVEO.in.", /given out/], ["interview.proveo.in", /given out/], ["rashmi-salon.proveo.in", /given out/], ["x.netlify.app", /another company/], ["rashmi.blogspot.com", /another company/], ["localhost", /ending is missing/], ["a.local", /isn’t used/], ["rashmi.test", /isn’t used/], ["co.in", /before the ending/], ["a.b.c.rashmi.in", /one part before/], ["proveo-login.com", /mistaken/], ["hdfc-bank.in", /mistaken/], ["login.rashmi.in", /mistaken/], ["proveo.co.in", /mistaken/], ["-x.in", /doesn’t look/], ["ra_shmi.in", /doesn’t look/], ["javascript:alert(1)", /doesn’t look|missing/], ["rashmi.in/../../x@evil.com", /./]];
  for (const [s, why] of no) { const x = r(s); if (s.includes("evil")) { assert.ok(x === "rashmi.in" || x.startsWith("!"), x); continue; } assert.match(x, /^!/, s); assert.match(x, why, s); }
  assert.equal(r("rashmi.test", true), "rashmi.test");
});
test("the bare domain and the Name box", () => {
  assert.equal(rootOf("a.rashmi.co.in"), "rashmi.co.in"); assert.equal(rootOf("rashmi.in"), "rashmi.in"); assert.equal(rootOf("shop.rashmi.com"), "rashmi.com"); assert.equal(rootOf("dr.rashmi.in"), "rashmi.in");
  assert.equal(boxOf("rashmi.in"), "@"); assert.equal(boxOf("rashmi.in", "_proveo"), "_proveo"); assert.equal(boxOf("shop.rashmi.co.in", "_proveo"), "_proveo.shop"); assert.equal(boxOf("shop.rashmi.in"), "shop");
  assert.deepEqual(needs("rashmi.in", "k").map((n) => [n.type, n.box]), [["TXT", "_proveo"], ["A", "@"], ["CNAME", "www"]]);
  assert.deepEqual(needs("shop.rashmi.in", "k").map((n) => [n.type, n.box]), [["TXT", "_proveo.shop"], ["CNAME", "shop"]]);
  assert.match(asText("rashmi.in", needs("rashmi.in", "k")), /MX records/);
});

// A small address book. "CNAME name" leads to another name, as the real one follows it.
const book = (z: Record<string, string[]>, gone: string[] = [], broken: string[] = []): Ask => async (name, type) => {
  z = { "A apex-loadbalancer.netlify.com": ["75.2.60.5", "99.83.0.1"], "A proveo-in.netlify.app": ["3.3.3.3"], ...z };
  if (gone.some((g) => name === g || name.endsWith(`.${g}`))) return { status: 3, values: [], via: [] };
  if (broken.some((g) => name === g || name.endsWith(`.${g}`))) return { status: 2, values: [], via: [] };
  const via: string[] = []; let at = name;
  while (z[`CNAME ${at}`] && via.length < 5) { at = z[`CNAME ${at}`][0]; via.push(at); }
  return { status: 0, values: z[`${type} ${at}`] ?? [], via };
};
const good = { "TXT _proveo.rashmi.in": ["proveo-site=k1"], "A rashmi.in": ["75.2.60.5"], "CNAME www.rashmi.in": ["proveo-in.netlify.app"] };
const at = (l: Awaited<ReturnType<typeof inspect>>, k: string) => l.find((x) => x.key === k)?.say ?? "";
test("everything right", async () => {
  assert.ok(allRight(await inspect("rashmi.in", "k1", book(good))));
  assert.ok(allRight(await inspect("rashmi.in", "k1", book({ ...good, "CNAME www.rashmi.in": ["rashmi.in"] }))), "www that follows the domain, as GoDaddy sets it");
  assert.ok(allRight(await inspect("rashmi.in", "k1", book({ ...good, "TXT _proveo.rashmi.in": [], "TXT rashmi.in": ["v=spf1 -all", "proveo-site=k1"] }))), "code on the domain itself");
  assert.ok(allRight(await inspect("rashmi.in", "k1", book({ ...good, "A rashmi.in": ["75.2.60.5", "99.83.0.1"] }))), "the host's own name on the bare domain");
  assert.ok(allRight(await inspect("shop.rashmi.in", "k1", book({ "TXT _proveo.shop.rashmi.in": ["proveo-site=k1"], "CNAME shop.rashmi.in": ["proveo-in.netlify.app"], "AAAA proveo-in.netlify.app": ["::1"] }))));
  assert.ok(allRight(await inspect("rashmi.in", "k1", book({ ...good, "CAA rashmi.in": ['0 issue "letsencrypt.org"', '0 issue "digicert.com"'] }))));
});
test("each mistake gets its own plain answer", async () => {
  const say = async (z: Record<string, string[]>, k: string, name = "rashmi.in") => at(await inspect(name, "k1", book({ ...good, ...z })), k);
  assert.match(await say({ "TXT _proveo.rashmi.in": [] }, "proof"), /can’t see this one yet/);
  assert.match(await say({ "TXT _proveo.rashmi.in": ["proveo-site=other"] }, "proof"), /isn’t this site’s code/);
  assert.match(await say({ "TXT _proveo.rashmi.in": ["hello"] }, "proof"), /Replace it/);
  assert.match(await say({ "TXT _proveo.rashmi.in": [], "TXT _proveo.rashmi.in.rashmi.in": ["proveo-site=k1"] }, "proof"), /too long.*only _proveo,/);
  assert.match(await say({ "A rashmi.in": [] }, "root"), /doesn’t point anywhere/);
  assert.match(await say({ "A rashmi.in": ["1.2.3.4"] }, "root"), /still points to 1\.2\.3\.4.*75\.2\.60\.5/);
  assert.match(await say({ "A rashmi.in": ["75.2.60.5", "1.2.3.4"] }, "root"), /second A record with 1\.2\.3\.4/);
  assert.match(await say({ "A rashmi.in": ["104.21.3.4"] }, "root"), /DNS only/);
  assert.match(await say({ "AAAA rashmi.in": ["2001:db8::1"] }, "v6"), /Delete it/);
  assert.ok(!(await inspect("rashmi.in", "k1", book({ ...good, "A rashmi.in": ["104.21.3.4"], "AAAA rashmi.in": ["2606:4700::1"] }))).some((x) => x.key === "v6"), "Cloudflare's own AAAA isn't theirs to delete");
  assert.match(await say({ "CNAME www.rashmi.in": ["shops.myshopify.com"] }, "www"), /still points to shops\.myshopify\.com/);
  assert.match(await say({ "CNAME www.rashmi.in": ["rashmi.in"], "A rashmi.in": ["1.2.3.4"] }, "www"), /follows your domain/);
  assert.match(await say({ "CAA rashmi.in": ['0 issue "digicert.com"'] }, "caa"), /letsencrypt\.org/);
  const none = await inspect("rashmi.in", "k1", book({}, ["rashmi.in"])); assert.equal(none.length, 1); assert.match(none[0].say, /can’t find rashmi\.in/); assert.ok(!allRight(none) && !proven(none));
  assert.match((await inspect("rashmi.in", "k1", book({}, [], ["rashmi.in"])))[0].say, /aren’t answering/);
  assert.match(at(await inspect("shop.rashmi.in", "k1", book({ "A shop.rashmi.in": ["1.2.3.4"] })), "sub"), /still points to 1\.2\.3\.4/);
});
test("reads the address book's JSON", () => {
  assert.deepEqual(readAnswer({ Status: 0, Answer: [{ name: "www.x.in.", type: 5, TTL: 60, data: "Proveo-In.netlify.app." }, { name: "proveo-in.netlify.app.", type: 1, TTL: 60, data: "3.3.3.3" }] }, 1), { status: 0, via: ["proveo-in.netlify.app"], values: ["3.3.3.3"] });
  assert.deepEqual(readAnswer({ Status: 0, Answer: [{ type: 16, data: '"proveo-site=k1"' }, { type: 16, data: '"part one" " and two"' }, { type: 16, data: "bare" }] }, 16).values, ["proveo-site=k1", "part one and two", "bare"]);
  assert.deepEqual(readAnswer({ Status: 3 }, 1), { status: 3, via: [], values: [] });
  assert.match(readAnswer({ Status: 0, Answer: [{ type: 257, data: "\\# 22 00 05 69 73 73 75 65 6c 65 74 73 65 6e 63 72 79 70 74 2e 6f 72 67" }] }, 257).values[0], /^0 issue "letsencrypt\.org"$/);
  assert.throws(() => readAnswer("<html>", 1)); assert.throws(() => readAnswer({}, 1));
});
