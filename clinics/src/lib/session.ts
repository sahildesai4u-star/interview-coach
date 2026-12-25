import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { TEST } from "./config";

// Signing in is by a code sent to the clinic's email. The cookie belongs to this one host only ("__Host-"),
// so neither proveo.in nor any clinic's address ever sees it, and Proveo's own sign-in is not used here.
const NAME = process.env.NODE_ENV === "production" ? "__Host-clinics" : "clinics";
let key: Buffer | null = null;
function secret() {
  if (key) return key;
  const own = (process.env.APP_SECRET || "").trim();
  // A test copy may borrow its storage key as the seed; the real site must have its own secret.
  const seed = own || (TEST ? process.env.BLOB_READ_WRITE_TOKEN || "local-only" : "");
  if (!seed) throw new Error("APP_SECRET is not set");
  return (key = crypto.createHash("sha256").update(`clinics:${seed}`).digest());
}
export const sign = (text: string) => crypto.createHmac("sha256", secret()).update(text).digest("base64url");
export const same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); };
export const emailKey = (email: string) => crypto.createHmac("sha256", secret()).update(`e:${email.toLowerCase()}`).digest("hex").slice(0, 32);
export const newId = () => crypto.randomBytes(12).toString("hex");

export type Session = { email: string; admin: boolean };
const ADMINS = () => (process.env.CLINICS_ADMINS || "").toLowerCase().split(/[\s,]+/).filter(Boolean);
export const isAdminEmail = (e: string) => ADMINS().includes(e.toLowerCase());

export async function session(): Promise<Session | null> {
  const raw = (await cookies()).get(NAME)?.value || "";
  const [body, mac] = raw.split(".");
  if (!body || !mac || !same(sign(`s:${body}`), mac)) return null;
  try {
    const v = JSON.parse(Buffer.from(body, "base64url").toString()) as { e: string; a?: 1; x: number };
    if (v.x < Date.now()) return null;
    // On the real site an approver must still be on the list; on a test copy the test bar can switch to that role.
    return { email: v.e, admin: isAdminEmail(v.e) || (TEST && v.a === 1) };
  } catch { return null; }
}
export async function signIn(email: string, admin = false) {
  const body = Buffer.from(JSON.stringify({ e: email.toLowerCase(), ...(admin ? { a: 1 } : {}), x: Date.now() + 30 * 86_400_000 })).toString("base64url");
  (await cookies()).set(NAME, `${body}.${sign(`s:${body}`)}`, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 30 * 86_400 });
}
export async function signOut() { (await cookies()).set(NAME, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0 }); }

/** Requests that change something must come from our own pages. */
export function sameOrigin(req: Request) {
  const o = req.headers.get("origin");
  if (!o) return req.headers.get("sec-fetch-site") === "same-origin";
  try { return new URL(o).host === (req.headers.get("x-forwarded-host") || req.headers.get("host")); } catch { return false; }
}

// A small in-memory brake on bursts from one address. The lasting limits are kept in storage.
const seen = new Map<string, { n: number; till: number }>();
export function allow(k: string, limit: number, seconds: number) {
  const now = Date.now();
  if (seen.size > 5000) for (const [i, v] of seen) if (v.till < now) seen.delete(i);
  if (seen.size > 9000) seen.clear();
  const v = seen.get(k);
  if (!v || v.till < now) { seen.set(k, { n: 1, till: now + seconds * 1000 }); return true; }
  return ++v.n <= limit;
}
export const ip = (req: Request) => (req.headers.get("x-vercel-forwarded-for") || req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
export const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
export const oops = (error: string, status = 400, more: object = {}) => json({ error, ...more }, status);
