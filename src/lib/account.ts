import "server-only";
import crypto from "node:crypto";
import { BRAND } from "./config";
import { read, update } from "./store";
import { base32, linkFor, matchStep, paperCodes, unbase32 } from "./totp";
import { emailKey, secretFor, sign } from "./keys";

// One record for each email that signs in: its clinics, and its second step if it has one.
export type Second = { box: string; on: boolean; since: number | null; last: number; paper: string[]; tries: number; lockTill: number };
export type Account = { email: string; clinics: string[]; v?: number; second?: Second };
const A = (email: string) => `account/${emailKey(email)}`;
export const account = async (email: string) => (await read<Account>(A(email)))?.data ?? null;
export const editAccount = (email: string, f: (a: Account) => Account | null) => update<Account>(A(email), f, () => ({ email: email.toLowerCase(), clinics: [] }));

// The shared secret is kept locked with a key that isn't in the storage.
const lock = (s: string) => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv("aes-256-gcm", secretFor("second"), iv), b = Buffer.concat([c.update(s, "utf8"), c.final()]); return Buffer.concat([iv, c.getAuthTag(), b]).toString("base64url"); };
const unlock = (s: string) => { const b = Buffer.from(s, "base64url"), d = crypto.createDecipheriv("aes-256-gcm", secretFor("second"), b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8"); };
const paperHash = (email: string, c: string) => sign(`paper:${email.toLowerCase()}:${c.toLowerCase().replace(/[^a-z0-9]/g, "")}`);

/** Makes a new secret, not in use until a code from it has been typed in. */
export async function beginSecond(email: string) {
  const secret = base32(crypto.randomBytes(20));
  const a = await editAccount(email, (x) => (x.second?.on ? null : { ...x, second: { box: lock(secret), on: false, since: null, last: 0, paper: [], tries: 0, lockTill: 0 } }));
  return a ? { secret, link: linkFor(secret, email, BRAND) } : null;
}
const TRIES = 5, WAIT = 15 * 60_000;
/** Checks a code from the app, or a paper code when `paper` is allowed. Each try is counted before it is compared. */
export async function checkSecond(email: string, code: string, o: { paper?: boolean; turnOn?: boolean } = {}): Promise<"ok" | "paper" | "wrong" | "locked" | "none"> {
  const now = Date.now(); let shut = false, none = false;
  const a = await editAccount(email, (x) => {
    const s = x.second; none = !s || (!s.on && !o.turnOn); if (none || !s) return null;
    shut = s.lockTill > now; if (shut) return null;
    const tries = s.tries + 1;
    return { ...x, second: { ...s, tries: tries >= TRIES ? 0 : tries, lockTill: tries >= TRIES ? now + WAIT : 0 } };
  });
  if (none) return "none";
  if (shut || !a?.second) return "locked";
  let how: "ok" | "paper" | "wrong" = "wrong";
  await editAccount(email, (x) => {
    const s = x.second; how = "wrong"; if (!s) return null;
    const step = matchStep(unbase32(unlock(s.box)), code.replace(/\s/g, ""), now, s.last), i = o.paper && step === null ? s.paper.indexOf(paperHash(email, code)) : -1;
    if (step === null && i < 0) return null;
    how = step !== null ? "ok" : "paper";
    return { ...x, second: { ...s, tries: 0, lockTill: 0, last: step ?? s.last, paper: i >= 0 ? s.paper.filter((_, n) => n !== i) : s.paper } };
  });
  return how;
}
/** Turns the second step on and gives the paper codes, which are shown this once. Every other sign-in ends. */
export async function turnOn(email: string) {
  const codes = paperCodes();
  const a = await editAccount(email, (x) => (x.second ? { ...x, v: (x.v ?? 0) + 1, second: { ...x.second, on: true, since: Date.now(), paper: codes.map((c) => paperHash(email, c)) } } : null));
  return a ? codes : null;
}
export async function newPaper(email: string) { const codes = paperCodes(); await editAccount(email, (x) => (x.second?.on ? { ...x, second: { ...x.second, paper: codes.map((c) => paperHash(email, c)) } } : null)); return codes; }
export const turnOff = (email: string) => editAccount(email, (x) => ({ email: x.email, clinics: x.clinics, v: (x.v ?? 0) + 1 }));
export const endOthers = (email: string) => editAccount(email, (x) => ({ ...x, v: (x.v ?? 0) + 1 }));
