import "server-only";
import crypto from "node:crypto";
import { APP_HOST, TEST } from "./config";
import { secretFor } from "./keys";

// "Continue with Google", straight to Google's own sign-in. We ask only for the email address.
const ID = (process.env.GOOGLE_CLIENT_ID || "").trim(), SECRET = (process.env.GOOGLE_CLIENT_SECRET || "").trim();
export const googleMode = (): "google" | "practice" | "off" => (ID && SECRET ? "google" : TEST ? "practice" : "off");
export const JAR = process.env.NODE_ENV === "production" ? "__Host-google" : "google";
const back = () => `https://${process.env.GOOGLE_BACK_HOST || APP_HOST}/api/google/back`;
const b64 = (b: Buffer) => b.toString("base64url");
const mac = (s: string) => crypto.createHmac("sha256", secretFor("google")).update(s).digest("base64url");

/** The address at Google, and a note for our own cookie that ties the answer to this one browser. */
export function toGoogle(next: string) {
  const state = b64(crypto.randomBytes(18)), nonce = b64(crypto.randomBytes(18)), proof = b64(crypto.randomBytes(32));
  const note = b64(Buffer.from(JSON.stringify({ state, nonce, proof, next, till: Date.now() + 10 * 60_000 })));
  const q = new URLSearchParams({ client_id: ID, redirect_uri: back(), response_type: "code", scope: "openid email", state, nonce, code_challenge: b64(crypto.createHash("sha256").update(proof).digest()), code_challenge_method: "S256", prompt: "select_account" });
  return { url: `https://accounts.google.com/o/oauth2/v2/auth?${q}`, note: `${note}.${mac(note)}` };
}
/** The confirmed email address, or null. The answer is fetched from Google itself, so nobody in between can change it. */
export async function fromGoogle(q: URLSearchParams, jar: string): Promise<{ email: string; next: string } | null> {
  const [note, sig] = jar.split(".");
  if (!note || !sig || mac(note) !== sig) return null;
  const n = JSON.parse(Buffer.from(note, "base64url").toString()) as { state: string; nonce: string; proof: string; next: string; till: number };
  if (n.till < Date.now() || q.get("state") !== n.state || !q.get("code")) return null;
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", signal: AbortSignal.timeout(10000), headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ code: q.get("code")!, client_id: ID, client_secret: SECRET, redirect_uri: back(), grant_type: "authorization_code", code_verifier: n.proof }) }).catch(() => null);
  const t = (await r?.json().catch(() => null)) as { id_token?: string } | null;
  if (!r?.ok || !t?.id_token) { console.error("Google sign-in failed", r?.status); return null; }
  const c = JSON.parse(Buffer.from(t.id_token.split(".")[1], "base64url").toString()) as { iss: string; aud: string; exp: number; nonce: string; email?: string; email_verified?: boolean };
  const ok = ["https://accounts.google.com", "accounts.google.com"].includes(c.iss) && c.aud === ID && c.exp * 1000 > Date.now() && c.nonce === n.nonce && c.email && c.email_verified === true;
  return ok ? { email: c.email!.toLowerCase(), next: n.next } : null;
}
export const safeNext = (v: string | null) => (v === "/register" ? "/register?back=1" : "");
