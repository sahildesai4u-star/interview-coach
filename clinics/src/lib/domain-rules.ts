// A business's own domain: what may be typed, which settings it needs, and what is wrong with them. No network and no storage,
// so every rule can be tested by itself. lib/domains.ts asks the questions and keeps the answers.

/** Where the sites live. A bare domain can only point to a number; every other name points to the host's name. */
export const EDGE_NAME = "proveo-in.netlify.app", EDGE_IP = "75.2.60.5";
/** The host's own name for that number. Some domain companies can point a bare domain to a name, and get its present numbers. */
export const EDGE_ROOT = "apex-loadbalancer.netlify.com";
export const CODE = "proveo-site=";

export type LineKey = "name" | "proof" | "root" | "www" | "sub" | "v6" | "caa";
/** One setting, and what we found when we last looked. */
export type DomainLine = { key: LineKey; ok: boolean; say: string };
export type OwnDomain = {
  name: string; code: string; addedAt: number;
  /** The code was seen in the domain's settings. From then on no other site can have this domain. */
  provenAt: number | null;
  /** Every setting is right, and Proveo has to add the domain at the host. */
  readyAt: number | null;
  /** It opens the site. */
  onAt: number | null;
  /** It used to open the site, and since then it doesn't. */
  badAt: number | null;
  checkedAt: number | null;
  lines: DomainLine[];
};
export type DomainState = "todo" | "ours" | "on" | "down";
export const domainState = (d: OwnDomain): DomainState => (d.onAt ? (d.badAt ? "down" : "on") : d.readyAt ? "ours" : "todo");

// ---------- what may be typed ----------

/** A letter for letter host name with at least one dot. Also what the middleware lets through. */
export const HOST_OK = /^(?=.{4,190}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,24}|xn--[a-z0-9-]{2,59})$/;
/** Second parts that work like an ending, as in rashmisalon.co.in. */
const HALF = new Set("co com net org gen firm ind edu ac gov res nic mil or ne go gob ltd plc me nhs sch 5g 6g ai am bihar biz business ca cn coop cs delhi dr er gujarat info int internet io pg post pro travel tv uk up us".split(" "));
/** Free addresses that belong to another company, so nobody can change their settings. */
const FREE = /(^|\.)(netlify\.(app|com)|vercel\.app|blogspot\.[a-z.]+|wordpress\.com|wixsite\.com|wixstudio\.(io|com)|myshopify\.com|github\.io|pages\.dev|workers\.dev|web\.app|firebaseapp\.com|business\.site|godaddysites\.com|weebly\.com|squarespace\.com|webflow\.io|herokuapp\.com|onrender\.com|dotpe\.in|instamojo\.com|google\.com|facebook\.com|instagram\.com|wa\.me|linktr\.ee|justdial\.com|indiamart\.com|zomato\.com|swiggy\.com|practo\.com)$/;
const NOWHERE = /\.(test|example|invalid|localhost|local|internal|lan|home|onion|arpa)$/;

/** The bare domain that a name belongs to: shop.rashmi.co.in gives rashmi.co.in. */
export function rootOf(name: string) {
  const p = name.split("."), two = p.length > 2 && p.at(-1)!.length === 2 && HALF.has(p.at(-2)!);
  return p.slice(two ? -3 : -2).join(".");
}
/** The part before the bare domain, as a domain company's Name box wants it. "@" is the bare domain itself. */
export const boxOf = (name: string, more = "") => [more, name === rootOf(name) ? "" : name.slice(0, -rootOf(name).length - 1)].filter(Boolean).join(".") || "@";

/** Makes one clean name of whatever was typed or pasted, or says why it can't be used. `practice` lets made-up endings through on a test copy. */
export function readDomain(typed: string, o: { root: string; practice?: boolean; famous?: (label: string) => boolean }): { name: string } | { error: string } {
  const t = typed.trim().toLowerCase().replace(/[\u200b-\u200d\u2060\ufeff]/g, "").replace(/。/g, ".");
  if (!t) return { error: "Type your domain, like rashmisalon.in." };
  if (t.length > 300) return { error: "That is too long for a domain." };
  if (/^[^\s/@]+@[^\s/@]+$/.test(t)) return { error: "That is an email address. Type only the part after the @, if that domain is yours." };
  let h = "";
  try { h = new URL(/^[a-z]+:\/\//.test(t) ? t : `http://${t}`).hostname.replace(/\.$/, "").replace(/^www\./, ""); } catch { /* said below */ }
  if (/^[\d.]+$/.test(h) || h.includes("[")) return { error: "That is a number, not a domain. It looks like rashmisalon.in." };
  if (!h) return { error: "This doesn’t look like a domain. It looks like rashmisalon.in." };
  if (!h.includes(".")) return { error: "The ending is missing. A domain looks like rashmisalon.in or rashmisalon.com." };
  if (!HOST_OK.test(h)) return { error: "This doesn’t look like a domain. Use only letters, numbers, hyphens and dots, like rashmisalon.in." };
  if (h === o.root || h.endsWith(`.${o.root}`)) return { error: `Addresses that end in ${o.root} are given out by Proveo. Type a domain that you bought yourself.` };
  if (FREE.test(h)) return { error: "This address belongs to another company, so its settings can’t be changed. You need a domain of your own." };
  if (NOWHERE.test(h) && !o.practice) return { error: "This ending isn’t used on the internet. Please check the spelling." };
  const root = rootOf(h), p = root.split(".");
  if (p.length === 2 && p[1].length === 2 && HALF.has(p[0])) return { error: "The name before the ending is missing. It looks like rashmisalon.co.in." };
  if (h.split(".").length > root.split(".").length + 2) return { error: "Please use the domain itself, or one part before it, like shop.rashmisalon.in." };
  // The same names that nobody may take under our own address, such as banks and big companies.
  if (h.split(".").slice(0, -1).some((x) => o.famous?.(x))) return { error: "This could be mistaken for another organisation. If it is really yours, write to support@proveo.in and we look at it with you." };
  return { name: h };
}

// ---------- which settings it needs ----------

export type Need = { key: "proof" | "root" | "www" | "sub"; type: "TXT" | "A" | "CNAME"; box: string; value: string; why: string };
export function needs(name: string, code: string): Need[] {
  const proof: Need = { key: "proof", type: "TXT", box: boxOf(name, "_proveo"), value: `${CODE}${code}`, why: "Shows us that the domain is yours" };
  return name === rootOf(name)
    ? [proof, { key: "root", type: "A", box: "@", value: EDGE_IP, why: `Opens your site at ${name}` }, { key: "www", type: "CNAME", box: "www", value: EDGE_NAME, why: `Opens it at www.${name} too` }]
    : [proof, { key: "sub", type: "CNAME", box: boxOf(name), value: EDGE_NAME, why: `Opens your site at ${name}` }];
}

// ---------- reading the answers ----------

/** One answer from the internet's address book. `status` 0 is an answer, 3 is "no such name", 2 is "its own servers don't answer". */
export type Answer = { status: number; values: string[]; via: string[] };
export type Ask = (name: string, type: "A" | "AAAA" | "TXT" | "CAA") => Promise<Answer>;

const CLOUDFLARE = /^(104\.(1[6-9]|2\d|3[01])|172\.(6[4-9]|7[01])|188\.114\.(9[6-9]|1[01]\d))\./;
const LATE = "If you have just added it, this can take an hour, sometimes a day.";
const some = (v: string[]) => (v.length > 1 ? `${v.slice(0, -1).join(", ")} and ${v.at(-1)}` : v[0]);

/** Looks at everything a domain needs and says what is right and what isn't. It throws when the address book itself can't be reached. */
export async function inspect(name: string, code: string, ask: Ask): Promise<DomainLine[]> {
  // Our host's own numbers. Without them the one number we know still counts.
  const own = (n: string) => ask(n, "A").catch((): Answer => ({ status: 0, values: [], via: [] }));
  const root = rootOf(name), bare = name === root, [a, txt, top, edge, host] = await Promise.all([ask(name, "A"), ask(`_proveo.${name}`, "TXT"), ask(name, "TXT"), own(EDGE_ROOT), own(EDGE_NAME)]);
  const numbers = new Set([EDGE_IP, ...edge.values]), hosts = new Set([...numbers, ...host.values]), out: DomainLine[] = [];
  const say = (key: LineKey, ok: boolean, text: string) => { out.push({ key, ok, say: text }); };

  // A name that nobody has registered has no settings at all, so the rest would only confuse.
  const owner = bare ? a : await ask(root, "A");
  if (owner.status === 3) { say("name", false, `We can’t find ${root}. Check the spelling, and that it hasn’t run out. A domain bought today can take a day to appear.`); return out; }
  if (owner.status !== 0) { say("name", false, `The servers that keep ${root}’s settings aren’t answering properly. Please ask the company where you bought it.`); return out; }

  // The code, on its own name or on the domain itself. Both can only be written by whoever holds the domain.
  const want = `${CODE}${code}`, codes = [...txt.values, ...top.values].map((v) => v.trim());
  if (codes.includes(want)) say("proof", true, "We found your code, so we know that the domain is yours.");
  else {
    const near = codes.find((v) => v.toLowerCase().includes("proveo-site"));
    if (near) say("proof", false, `We found “${near.slice(0, 60)}”, which isn’t this site’s code. Copy the value again, exactly as it stands here.`);
    else if ((await ask(`_proveo.${name}.${root}`, "TXT")).values.length) say("proof", false, `It was saved under a name that is too long. In the Name box, type only ${boxOf(name, "_proveo")}, because your domain company adds the rest by itself.`);
    else if (txt.values.length) say("proof", false, `The text there is “${txt.values[0].slice(0, 60)}”. Replace it with the value shown here.`);
    else say("proof", false, `We can’t see this one yet. ${LATE}`);
  }

  const wrong = (x: Answer, right: Set<string>) => x.values.filter((v) => !right.has(v));
  const between = "Cloudflare stands in between. In Cloudflare, give this record the value shown here, and switch it from “Proxied” to “DNS only”.";
  if (bare) {
    const off = wrong(a, numbers);
    if (!a.values.length) say("root", false, `Your domain doesn’t point anywhere yet. ${LATE}`);
    else if (!off.length) say("root", true, "Your domain points to your site.");
    else if (off.some((v) => CLOUDFLARE.test(v))) say("root", false, between);
    else if (off.length < a.values.length) say("root", false, `There is a second A record with ${some(off)}. Delete that one and keep ${EDGE_IP}.`);
    else say("root", false, `Your domain still points to ${some(off)}. Change that A record to ${EDGE_IP}. If it can’t be changed, switch off “parking” or “forwarding” for the domain first.`);
    const six = await ask(name, "AAAA");
    // Cloudflare answers with an AAAA of its own while it stands in between, and nobody can delete that one.
    if (six.values.length && !off.some((v) => CLOUDFLARE.test(v))) say("v6", false, `There is also an AAAA record for ${name}. Delete it, because it sends some visitors somewhere else.`);
    const w = await ask(`www.${name}`, "A");
    if (w.via.includes(EDGE_NAME) || (w.values.length && !wrong(w, hosts).length)) say("www", true, `www.${name} points to your site too.`);
    else if (w.values.some((v) => CLOUDFLARE.test(v))) say("www", false, between);
    // www often just follows the bare domain, and then it comes right together with it.
    else if (w.via.includes(name)) say("www", false, "This one follows your domain, so it comes right as soon as the line above does.");
    else if (w.values.length || w.via.length) say("www", false, `www.${name} still points to ${w.via.length ? w.via[0] : some(w.values)}. Change it to ${EDGE_NAME}.`);
    else if ((await ask(`www.${name}.${name}`, "A")).via.length) say("www", false, "It was saved under a name that is too long. In the Name box, type only www.");
    else say("www", false, `We can’t see this one yet. ${LATE}`);
  } else {
    if (a.via.includes(EDGE_NAME) || (a.values.length && !wrong(a, hosts).length)) say("sub", true, `${name} points to your site.`);
    else if (a.values.some((v) => CLOUDFLARE.test(v))) say("sub", false, between);
    else if (a.values.length || a.via.length) say("sub", false, `${name} still points to ${a.via.length ? a.via[0] : some(a.values)}. Change it to ${EDGE_NAME}.`);
    else if ((await ask(`${name}.${root}`, "A")).via.length) say("sub", false, `It was saved under a name that is too long. In the Name box, type only ${boxOf(name)}.`);
    else say("sub", false, `We can’t see this one yet. ${LATE}`);
  }

  // Few domains have this. The nearest name that has any such record decides who may make the security certificate.
  for (const at of bare ? [name] : [name, root]) {
    const rules = (await ask(at, "CAA")).values, issue = rules.filter((v) => /\bissue\b/i.test(v));
    if (!rules.length) continue;
    if (issue.length && !issue.some((v) => /letsencrypt\.org/i.test(v))) say("caa", false, "Your domain has a CAA record that stops us from making its security certificate. Add one more CAA record: tag issue, value letsencrypt.org.");
    break;
  }
  return out;
}
export const allRight = (l: DomainLine[]) => l.length > 0 && l.every((x) => x.ok);
export const proven = (l: DomainLine[]) => l.some((x) => x.key === "proof" && x.ok);

/** Reads the answer that Google's and Cloudflare's address books both give as JSON. */
export function readAnswer(j: unknown, type: number): Answer {
  const x = j as { Status?: number; Answer?: { name?: string; type?: number; data?: string }[] }, all = Array.isArray(x?.Answer) ? x.Answer : [], bare = (s = "") => s.toLowerCase().replace(/\.$/, "");
  if (typeof x?.Status !== "number") throw new Error("No DNS answer");
  // A long text comes in quoted pieces that belong together: "abc" "def".
  const text = (s: string) => (/^"/.test(s) ? [...s.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1].replace(/\\(.)/g, "$1")).join("") : s);
  // Some answers give this rarer kind as plain bytes: \# 22 00 05 69 73 …
  const caa = (s: string) => { const m = /^\\#\s+\d+\s+([0-9a-f\s]+)$/i.exec(s); if (!m) return s; const b = Buffer.from(m[1].replace(/\s/g, ""), "hex"), n = b[1] ?? 0; return `${b[0]} ${b.toString("latin1", 2, 2 + n)} "${b.toString("latin1", 2 + n)}"`; };
  return { status: x.Status, via: all.filter((r) => r.type === 5).map((r) => bare(r.data)), values: all.filter((r) => r.type === type).map((r) => { const d = String(r.data ?? ""); return type === 16 ? text(d) : type === 257 ? caa(d) : bare(d); }) };
}

/** The steps as plain text, for someone who looks after the domain for the owner. */
export const asText = (name: string, list: Need[]) => [`Settings for ${name} (DNS records). Please leave all other records as they are, above all the MX records for email.`, "", ...list.map((n, i) => `${i + 1}. Type: ${n.type}\n   Name: ${n.box}\n   Value: ${n.value}`), "", ...(name === rootOf(name) ? [`If there is already an A record for @, change it. There must be only one, and no AAAA record for @.`] : [])].join("\n").trim();
