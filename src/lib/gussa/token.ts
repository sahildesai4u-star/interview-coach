import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { CALLER_IDS, type CallerId, type Ending, type GussaLang, type Turn } from "./shared";

// The call in progress travels with the browser, signed, so what a visitor says is never written to our database.
// The signature means the browser can't rewrite the customer's lines, the temper or the score.

export type CallState = {
  v: 1;
  /** Row that counts this call against the daily limits. */
  id: string | null;
  caller: CallerId;
  lang: GussaLang;
  turns: Turn[];
  ended: Ending | null;
  /** Server voice allowed for this call (it has a monthly budget). */
  voice: boolean;
  exp: number;
};

const secret = () => process.env.IP_HASH_SALT || process.env.SUPABASE_SERVICE_ROLE_KEY || "proveo-dev";
const mac = (label: string, body: string | Buffer) => createHmac("sha256", `${secret()}:gussa:${label}`).update(body).digest();
const same = (a: Buffer, b: Buffer) => a.length === b.length && timingSafeEqual(a, b);

export function sealCall(s: CallState) {
  const body = Buffer.from(JSON.stringify(s)).toString("base64url");
  return `${body}.${mac("call", body).toString("base64url")}`;
}

export function openCall(token: unknown): CallState | null {
  if (typeof token !== "string" || token.length > 24000) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig || !same(Buffer.from(sig, "base64url"), mac("call", body))) return null;
  try {
    const s = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as CallState;
    return s.v === 1 && s.exp > Date.now() ? s : null;
  } catch {
    return null;
  }
}

/** A finished call in a short link: who called, the language, the score and the temper. No words, no names, nothing about the visitor. */
export type Challenge = { caller: CallerId; lang: GussaLang; score: number; final: number; start: number; replies: number };

export function challengeCode(c: Challenge) {
  const b = Buffer.from([1, CALLER_IDS.indexOf(c.caller) * 2 + (c.lang === "english" ? 1 : 0), c.score, c.final, c.start, c.replies]);
  return Buffer.concat([b, mac("code", b).subarray(0, 6)]).toString("base64url");
}

export function readChallenge(code: unknown): Challenge | null {
  if (typeof code !== "string" || !/^[A-Za-z0-9_-]{16}$/.test(code)) return null;
  const all = Buffer.from(code, "base64url");
  const b = all.subarray(0, 6);
  if (all.length !== 12 || b[0] !== 1 || !same(all.subarray(6), mac("code", b).subarray(0, 6))) return null;
  const caller = CALLER_IDS[b[1] >> 1];
  return caller ? { caller, lang: b[1] & 1 ? "english" : "hinglish", score: b[2], final: b[3], start: b[4], replies: b[5] } : null;
}
