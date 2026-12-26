import crypto from "node:crypto";
// The six-digit codes of an authenticator app (RFC 6238): a new one every 30 seconds, worked out from a secret that both sides know.
const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function base32(b: Buffer) { let bits = "", out = ""; for (const x of b) bits += x.toString(2).padStart(8, "0"); for (let i = 0; i < bits.length; i += 5) out += ABC[parseInt(bits.slice(i, i + 5).padEnd(5, "0"), 2)]; return out; }
export function unbase32(s: string) { let bits = ""; for (const c of s.toUpperCase().replace(/[^A-Z2-7]/g, "")) bits += ABC.indexOf(c).toString(2).padStart(5, "0"); return Buffer.from((bits.match(/.{8}/g) ?? []).map((x) => parseInt(x, 2))); }
export function codeAt(secret: Buffer, step: number) {
  const m = Buffer.alloc(8); m.writeBigUInt64BE(BigInt(step));
  const h = crypto.createHmac("sha1", secret).update(m).digest(), o = h[19] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}
export const stepOf = (now: number) => Math.floor(now / 30_000);
/** The step a code belongs to, allowing a phone clock that is 30 seconds off. A code already used is refused. */
export function matchStep(secret: Buffer, code: string, now: number, last: number): number | null {
  if (!/^\d{6}$/.test(code)) return null;
  let hit: number | null = null;
  for (const d of [0, -1, 1]) { const s = stepOf(now) + d; if (crypto.timingSafeEqual(Buffer.from(codeAt(secret, s)), Buffer.from(code)) && s > last) hit ??= s; }
  return hit;
}
export const linkFor = (secret: string, email: string, issuer: string) => `otpauth://totp/${encodeURIComponent(`${issuer}:${email}`)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
/** Written once on paper: eight codes of ten letters, without the ones people misread. */
export const paperCodes = (n = 8) => Array.from({ length: n }, () => { const s = Array.from(crypto.randomBytes(10), (x) => "abcdefghjkmnpqrstuvwxyz23456789"[x % 31]).join(""); return `${s.slice(0, 5)}-${s.slice(5)}`; });
