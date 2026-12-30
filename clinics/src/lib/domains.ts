import "server-only";
import crypto from "node:crypto";
import https from "node:https";
import { brake } from "./brake";
import { change, clock, freeDomain, load, note, refresh, tell } from "./clinics";
import { DAY, ROOT, TEST } from "./config";
import { allRight, domainState, EDGE_IP, inspect, proven, readAnswer, readDomain, rootOf, type Answer, type Ask, type OwnDomain } from "./domain-rules";
import { secretFor } from "./keys";
import { toClinic, toProveo } from "./notices";
import { famous } from "./rules";
import { create, read, update } from "./store";
import type { Clinic } from "./types";

// A business's own domain, from the first word typed to the page that opens there.
//
// 1. The owner names a domain and gets a code of their own. Nothing is reserved yet, so nobody can block a domain that isn't theirs.
// 2. The code turns up in the domain's settings. Only then does domain/<name> say whose site it is, and one domain has one site.
// 3. Every setting is right. Proveo adds the domain at the host by hand, because the host allows no other way without a key to the whole account.
// 4. The domain opens this very site. Its proveo.in address goes on working beside it, whatever happens to the domain.

const NUMBER = { A: 1, AAAA: 28, TXT: 16, CAA: 257 } as const;
const BOOKS = ["https://dns.google/resolve", "https://cloudflare-dns.com/dns-query"];
const PRACTICE = /\.(test|example)$/;
/** Settings that a tester made up for a domain that doesn't exist. Test copies only. */
export type PracticeZone = Record<string, string[]>;
const madeUp = async (name: string) => (TEST && PRACTICE.test(name) ? ((await read<PracticeZone>(`dnspractice/${rootOf(name)}`))?.data ?? {}) : null);

/** Asks one of the internet's two big public address books. */
const asker = (book: string): Ask => async (name, type): Promise<Answer> => {
  const zone = await madeUp(name);
  if (zone) {
    if (zone.gone) return { status: 3, values: [], via: [] };
    const via: string[] = []; let at = name;
    while (zone[`CNAME ${at}`]?.[0] && via.length < 5) { at = zone[`CNAME ${at}`][0]; via.push(at); }
    return { status: 0, values: at === "proveo-in.netlify.app" ? [] : zone[`${type} ${at}`] ?? [], via };
  }
  const r = await fetch(`${book}?name=${encodeURIComponent(name)}&type=${NUMBER[type]}`, { cache: "no-store", redirect: "error", headers: { accept: "application/dns-json" }, signal: AbortSignal.timeout(5000) });
  if (!r.ok) throw new Error(`Address book ${r.status}`);
  return readAnswer(await r.json(), NUMBER[type]);
};
/** What the domain's settings look like now, or null when neither book answers. One of them may still remember yesterday's settings, so the better answer counts. */
async function look(d: Pick<OwnDomain, "name" | "code">) {
  let best: OwnDomain["lines"] | null = null;
  const bad = (l: OwnDomain["lines"]) => l.filter((x) => !x.ok).length + (l[0]?.key === "name" ? 9 : 0);
  for (const b of BOOKS) {
    const l = await inspect(d.name, d.code, asker(b)).catch((e) => { console.error("Domain check", (e as Error).message); return null; });
    if (l && allRight(l)) return l;
    if (l && (!best || bad(l) < bad(best))) best = l;
  }
  return best;
}

/** Whether a name opens this site at our host, over https. It always goes to the host's own number, so a name that leads elsewhere is never visited. */
async function opens(name: string, slug: string): Promise<boolean> {
  if (TEST && PRACTICE.test(name)) return Boolean((await read(`edgepractice/${rootOf(name)}`))?.data);
  const get = (host: string) => new Promise<{ status: number; site: string; to: string }>((done) => {
    const none = { status: 0, site: "", to: "" };
    const r = https.get({ host, path: "/robots.txt", headers: { "user-agent": "Proveo domain check" }, timeout: 7000, agent: false,
      lookup: (_h, o, cb) => { if (o && typeof o === "object" && o.all) (cb as unknown as (e: null, a: { address: string; family: number }[]) => void)(null, [{ address: EDGE_IP, family: 4 }]); else (cb as (e: null, a: string, f: number) => void)(null, EDGE_IP, 4); } },
    (x) => { x.resume(); done({ status: x.statusCode ?? 0, site: String(x.headers["x-proveo-site"] ?? ""), to: String(x.headers.location ?? "") }); });
    r.on("timeout", () => r.destroy()); r.on("error", () => done(none));
  });
  const [a, w] = await Promise.all([get(name), name === rootOf(name) ? get(`www.${name}`) : null]);
  // www only leads on to the bare name. If its security certificate were missing, it couldn't even do that.
  return a.site === slug && (!w || w.status > 0);
}

/** The same site and domain always get the same code, so taking a domain out and putting it back needs no new record. */
const codeFor = (id: string, name: string) => crypto.createHmac("sha256", secretFor("domain")).update(`${id}:${name}`).digest("hex").slice(0, 24);

/** The owner names a domain. `sure` is Proveo itself, which may allow a name that sounds like someone else's. */
export async function setDomain(id: string, typed: string, by = "", sure = false): Promise<{ c: Clinic } | { error: string }> {
  const r = readDomain(typed, { root: ROOT, practice: TEST, famous: sure ? undefined : famous });
  if ("error" in r) return r;
  let why = "Please reload the page and try again.";
  const c = await change(id, (x) => {
    if (!x.approvedAt || x.status === "declined" || x.held) { why = "You can connect your own domain once we have approved your site."; return null; }
    if (x.domain?.name === r.name) { why = "This domain is already here."; return null; }
    if (x.domain) { why = `Take ${x.domain.name} out first. A site can have one domain of its own.`; return null; }
    const d: OwnDomain = { name: r.name, code: codeFor(id, r.name), addedAt: clock(x), provenAt: null, readyAt: null, onAt: null, badAt: null, checkedAt: null, lines: [] };
    return note({ ...x, domain: d }, `Started to connect ${r.name}`, by);
  });
  return c ? { c } : { error: why };
}

/** Takes the domain out. Visitors go on at the proveo.in address, which never stopped. */
export async function dropDomain(id: string, by = ""): Promise<{ c: Clinic } | { error: string }> {
  let was: OwnDomain | null = null;
  const c = await change(id, (x) => { was = x.domain ?? null; return was ? note({ ...x, domain: null }, `${was.name} taken out`, by) : null; });
  if (!c || !was) return { error: "There is no domain to take out." };
  const d = was as OwnDomain;
  await freeDomain(id, d.name);
  refresh(c.slug, d.name);
  if (d.readyAt) tell(c, toProveo.domainGone(c, d.name));
  return { c };
}

/** Makes this site the domain's one site, now that its code is in the settings. Gives the reason when it can't be. */
async function claim(id: string, name: string): Promise<string | null> {
  if (await create(`domain/${name}`, { id })) return null;
  const now = await read<{ id: string }>(`domain/${name}`);
  if (!now) return (await create(`domain/${name}`, { id })) ? null : "Please try again.";
  if (now.data.id === id) return null;
  // Someone else had it. A domain can be sold, so whoever can change its settings today wins, unless both codes still stand there.
  const other = await load(now.data.id);
  if (other?.domain?.name === name) {
    const theirs = await look(other.domain);
    if (!theirs) return "We couldn’t check this just now. Please try again in a few minutes.";
    if (proven(theirs)) return "This domain is still connected to another Proveo site. Take it out there first, or delete that site’s code from the domain’s settings.";
    await change(other.id, (x) => (x.domain?.name === name ? note({ ...x, domain: null }, `${name} now belongs to another site`) : null));
    tell(other, toClinic.domainLost(other, name));
  }
  await update<{ id: string }>(`domain/${name}`, (x) => (x.id === now.data.id ? { id } : null));
  return (await read<{ id: string }>(`domain/${name}`))?.data.id === id ? null : "Please try again.";
}

export const NOT_NOW = "We couldn’t look this up just now. Nothing has changed. Please try again in a few minutes.";
/** Looks at the domain again and moves it on, or says what is wrong. Never touches the proveo.in address. */
export async function checkDomain(id: string): Promise<{ c: Clinic } | { error: string }> {
  const was = await load(id), d = was?.domain;
  if (!was || !d) return { error: "There is no domain to check." };
  const lines = await look(d);
  if (!lines) return { error: NOT_NOW };
  // Once a domain is proven the code has done its work, so nothing stops when it is tidied away later.
  const mine = proven(lines), kept = !mine && Boolean(d.provenAt) && (await read<{ id: string }>(`domain/${d.name}`))?.data.id === id, stop = mine ? await claim(id, d.name) : null;
  const proof = (ok: boolean, say: string) => { const i = lines.findIndex((x) => x.key === "proof"); if (i >= 0) lines[i] = { key: "proof", ok, say }; };
  if (stop) proof(false, stop); else if (kept) proof(true, "We have already seen your code. You can leave it or delete it.");
  const right = allRight(lines);
  let up = right && (await opens(d.name, was.slug));
  // One slow answer is no reason to call a working domain broken.
  if (right && !up && d.onAt) { await new Promise((r) => setTimeout(r, 1500)); up = await opens(d.name, was.slug); }
  // Every setting is right, yet it doesn't open: that is ours to look at, and the owner has nothing to change.
  let ready = false, on = false, back = false;
  const c = await change(id, (x) => {
    ready = on = back = false;
    const y = x.domain, now = clock(x);
    if (!y || y.name !== d.name || y.addedAt !== d.addedAt) return null;
    const n: OwnDomain = { ...y, lines, checkedAt: now, provenAt: stop ? null : mine || kept ? y.provenAt ?? now : null };
    if (right && !n.readyAt) { n.readyAt = now; ready = !up; }
    if (!n.onAt && !right) n.readyAt = null;
    if (up && !n.onAt) { n.onAt = now; on = true; }
    else if (up && n.badAt) { n.badAt = null; back = true; }
    else if (!up && n.onAt && !n.badAt) n.badAt = now;
    const z = { ...x, domain: n };
    return on ? note(z, `${n.name} opens the site`) : back ? note(z, `${n.name} opens the site again`) : ready ? note(z, `${n.name} is set up right. Proveo adds it now`) : z;
  });
  if (!c?.domain) return { error: "Please reload the page and try again." };
  // One email for each time it becomes ready, and at most one a day if someone changes the settings to and fro.
  if (ready && (await once(c, `domain-ready:${d.name}:${new Date(clock(c)).toISOString().slice(0, 10)}`))) tell(c, toProveo.domainReady(c, d.name));
  if (on) tell(c, toClinic.domainOn(c, d.name));
  return { c };
}
async function once(c: Clinic, key: string) {
  let first = false;
  await change(c.id, (x) => { first = !x.sent[key]; return first ? { ...x, sent: { ...x.sent, [key]: clock(x) } } : null; });
  return first;
}

/** The daily look. A domain that has stopped working for a day brings one email to the owner and one to Proveo. */
export async function daily(c: Clinic) {
  if (!c.domain) return;
  const old = clock(c) - c.domain.addedAt > 60 * DAY;
  // Nobody has touched it for two months: no use in looking every day. The button on the page still works.
  if (domainState(c.domain) === "todo" && old) return;
  const r = await checkDomain(c.id);
  if ("error" in r) return;
  const d = r.c.domain!, now = clock(r.c);
  if (domainState(d) === "ours" && now - d.readyAt! > 2 * DAY && (await once(r.c, `domain-wait:${d.readyAt}`))) tell(r.c, toProveo.domainReady(r.c, d.name, true));
  if (d.badAt && now - d.badAt > 0.8 * DAY && (await once(r.c, `domain-bad:${d.badAt}`))) {
    if (!allRight(d.lines)) tell(r.c, toClinic.domainBad(r.c, d));
    tell(r.c, toProveo.domainBad(r.c, d));
  }
}

/** A sensible number of looks a day for one site. */
export const mayCheck = (id: string) => brake("domaincheck", id, 60);
