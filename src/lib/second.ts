import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { base32, linkFor, matchStep, paperCodes, unbase32 } from "@/lib/totp";

// The admin's second step: a six-digit code from an authenticator app, after the ordinary sign-in.
// The shared secret is kept locked with a key that isn't in the database, and the paper codes only as fingerprints.

type Second = { box: string; on: boolean; since: string | null; last: number; paper: string[]; tries: number; lockTill: number };
export type AdminState = { user_id: string; second: Second | null; v: number; alerts_seen_at: string | null; alerts_done: string[] | null; last_in_at: string | null };

const root = () => crypto.createHash("sha256").update(`admin:${process.env.SUPABASE_SERVICE_ROLE_KEY || "practice"}`).digest();
const keyFor = (use: string) => crypto.createHmac("sha256", root()).update(use).digest();
export const sign = (use: string, text: string) => crypto.createHmac("sha256", keyFor(use)).update(text).digest("base64url");
export const same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); };

const lock = (s: string) => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv("aes-256-gcm", keyFor("second"), iv), b = Buffer.concat([c.update(s, "utf8"), c.final()]); return Buffer.concat([iv, c.getAuthTag(), b]).toString("base64url"); };
const unlock = (s: string) => { const b = Buffer.from(s, "base64url"), d = crypto.createDecipheriv("aes-256-gcm", keyFor("second"), b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8"); };
const paperHash = (user: string, c: string) => sign("paper", `${user}:${c.toLowerCase().replace(/[^a-z0-9]/g, "")}`);

const db = () => createAdminClient().from("admin_state");
export async function adminState(user: string): Promise<AdminState> {
  const { data, error } = await db().select("*").eq("user_id", user).maybeSingle();
  // Not being able to read this must never let anyone past the second step.
  if (error) throw new Error("The sign-in check couldn't be read. Please try again.");
  return (data as AdminState | null) ?? { user_id: user, second: null, v: 0, alerts_seen_at: null, alerts_done: [], last_in_at: null };
}
export const saveState = async (user: string, more: Partial<AdminState>) => { const { error } = await db().upsert({ user_id: user, ...more }, { onConflict: "user_id" }); if (error) throw new Error("This couldn't be saved. Please try again."); };
/** Counts a try before it is compared, and only if nobody else counted one in between, so tries at the same moment can't add up to extra ones. */
async function countTry(st: AdminState, s: Second, now: number): Promise<boolean> {
  const tries = s.tries + 1, next: Second = { ...s, tries: tries >= 5 ? 0 : tries, lockTill: tries >= 5 ? now + 15 * 60_000 : 0 };
  const { data } = await db().update({ second: next, v: st.v }).eq("user_id", st.user_id).eq("second->>tries", String(s.tries)).select("user_id");
  return Boolean(data?.length);
}

/** Makes a new secret. It is not in use until a code from it has been typed in.
    A phone can reload this page while its owner is in the authenticator app, so for half an hour the same secret is shown again. */
export async function begin(user: string, email: string) {
  const st = await adminState(user), was = st.second;
  if (was?.on) return null;
  if (was?.since && Date.now() - Date.parse(was.since) < 30 * 60_000) { const secret = unlock(was.box); return { secret, link: linkFor(secret, email, "Proveo admin") }; }
  const secret = base32(crypto.randomBytes(20));
  await saveState(user, { second: { box: lock(secret), on: false, since: new Date().toISOString(), last: 0, paper: [], tries: 0, lockTill: 0 } });
  return { secret, link: linkFor(secret, email, "Proveo admin") };
}
export async function check(user: string, code: string, o: { paper?: boolean; turnOn?: boolean } = {}): Promise<"ok" | "paper" | "wrong" | "locked" | "none"> {
  const now = Date.now(), st = await adminState(user), s = st.second;
  if (!s || (!s.on && !o.turnOn)) return "none";
  if (s.lockTill > now) return "locked";
  if (!(await countTry(st, s, now))) return "wrong";
  const step = matchStep(unbase32(unlock(s.box)), code.replace(/\s/g, ""), now, s.last), i = o.paper && step === null ? s.paper.indexOf(paperHash(user, code)) : -1;
  if (step === null && i < 0) return s.tries + 1 >= 5 ? "locked" : "wrong";
  await saveState(user, { second: { ...s, tries: 0, lockTill: 0, last: step ?? s.last, paper: i >= 0 ? s.paper.filter((_, n) => n !== i) : s.paper } });
  return step !== null ? "ok" : "paper";
}
/** Switches it on, ends every other sign-in, and gives the paper codes, which are shown this once. */
export async function turnOn(user: string) {
  const st = await adminState(user), codes = paperCodes();
  if (!st.second) return null;
  await saveState(user, { v: st.v + 1, second: { ...st.second, on: true, since: new Date().toISOString(), paper: codes.map((c) => paperHash(user, c)) } });
  return codes;
}
export async function newPaper(user: string) { const st = await adminState(user), codes = paperCodes(); if (!st.second?.on) return null; await saveState(user, { second: { ...st.second, paper: codes.map((c) => paperHash(user, c)) } }); return codes; }
/** For a new phone: the old authenticator stops working and a new one has to be added at once. */
export async function turnOff(user: string) { const st = await adminState(user); await saveState(user, { v: st.v + 1, second: null }); }
export async function endOthers(user: string) { const st = await adminState(user); await saveState(user, { v: st.v + 1 }); }

// ---------- the pass a browser gets after the code ----------
const PASS = process.env.NODE_ENV === "production" ? "__Host-proveo-admin" : "proveo-admin", HOURS = 12;
export async function givePass(user: string) {
  const st = await adminState(user), body = Buffer.from(JSON.stringify({ u: user, v: st.v, x: Date.now() + HOURS * 3_600_000 })).toString("base64url");
  (await cookies()).set(PASS, `${body}.${sign("pass", body)}`, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: HOURS * 3600 });
  await saveState(user, { last_in_at: new Date().toISOString() });
}
export async function hasPass(st: AdminState): Promise<boolean> {
  const [body, mac] = ((await cookies()).get(PASS)?.value || "").split(".");
  if (!body || !mac || !same(sign("pass", body), mac)) return false;
  try { const p = JSON.parse(Buffer.from(body, "base64url").toString()) as { u: string; v: number; x: number }; return p.u === st.user_id && p.v === st.v && p.x > Date.now(); } catch { return false; }
}
export async function dropPass() { (await cookies()).set(PASS, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0 }); }
