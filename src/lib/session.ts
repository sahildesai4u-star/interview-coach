import "server-only";
import crypto from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { account } from "./account";
import { TEST } from "./config";
import { emailKey, same, sign } from "./keys";

// Signing in is by Google or by a code sent to the clinic's email, never a password. An authenticator app can be added as a second step.
// The cookie belongs to this one host only ("__Host-"), so neither proveo.in nor any clinic's address ever sees it.
const NAME = process.env.NODE_ENV === "production" ? "__Host-clinics" : "clinics";
export { emailKey, same, sign };
export const newId = () => crypto.randomBytes(12).toString("hex");

/** `second` is true when this sign-in passed the authenticator. */
export type Session = { email: string; admin: boolean; second: boolean };
const ADMINS = () => (process.env.CLINICS_ADMINS || "").toLowerCase().split(/[\s,]+/).filter(Boolean);
export const isAdminEmail = (e: string) => ADMINS().includes(e.toLowerCase());

type Cookie = { e: string; a?: 1; s?: 1; v?: number; x: number };
const visit = cache(async (): Promise<{ who: Session | null; step: "" | "code" | "setup"; email: string }> => {
  const none = { who: null, step: "" as const, email: "" };
  const raw = (await cookies()).get(NAME)?.value || "";
  const [body, mac] = raw.split(".");
  if (!body || !mac || !same(sign(`s:${body}`), mac)) return none;
  try {
    const v = JSON.parse(Buffer.from(body, "base64url").toString()) as Cookie;
    if (v.x < Date.now()) return none;
    const a = await account(v.e);
    // "Sign out everywhere" and turning the authenticator on or off end every older sign-in.
    if ((a?.v ?? 0) !== (v.v ?? 0)) return none;
    if (a?.second?.on && !v.s) return { who: null, step: "code", email: v.e };
    // On a test copy the test bar can switch to Proveo's role. On the real site an approver must be on the list and use an authenticator.
    if (TEST && v.a === 1) return { who: { email: v.e, admin: true, second: Boolean(v.s) }, step: "", email: v.e };
    const boss = isAdminEmail(v.e);
    return { who: { email: v.e, admin: boss && Boolean(v.s), second: Boolean(v.s) }, step: boss && !v.s ? "setup" : "", email: v.e };
  } catch { return none; }
});
export const session = async () => (await visit()).who;
/** What is still missing: the authenticator's code, or for an approver the authenticator itself. */
export const waitingFor = async () => { const v = await visit(); return { step: v.step, email: v.email }; };

export async function signIn(email: string, o: { admin?: boolean; second?: boolean } = {}) {
  const v = (await account(email))?.v ?? 0;
  const body = Buffer.from(JSON.stringify({ e: email.toLowerCase(), ...(o.admin ? { a: 1 } : {}), ...(o.second ? { s: 1 } : {}), v, x: Date.now() + 30 * 86_400_000 } satisfies Cookie)).toString("base64url");
  (await cookies()).set(NAME, `${body}.${sign(`s:${body}`)}`, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 30 * 86_400 });
}
/** Where to go after a sign-in. */
export const nextStop = async (email: string) => ((await account(email))?.second?.on ? "/login/second" : isAdminEmail(email) ? "/my/security" : "/my");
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
export const ip = (req: Request) => (req.headers.get("x-nf-client-connection-ip") || req.headers.get("x-vercel-forwarded-for") || req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
export const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
export const oops = (error: string, status = 400, more: object = {}) => json({ error, ...more }, status);
