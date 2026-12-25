import crypto from "node:crypto";
import { TEST } from "@/lib/config";
import { emailOk, words } from "@/lib/rules";
import { allow, emailKey, ip, isAdminEmail, json, oops, same, sameOrigin, sign, signIn } from "@/lib/session";
import { sendMail } from "@/lib/mail";
import { read, update } from "@/lib/store";

type Otp = { hash: string; till: number; tries: number; sent: number[] };
const hash = (email: string, code: string) => sign(`o:${email}:${code}`);

export async function POST(req: Request) {
  if (!sameOrigin(req)) return oops("Please reload the page and try again.", 403);
  const b = (await req.json().catch(() => ({}))) as { email?: string; code?: string };
  const email = words(b.email, 120).toLowerCase(), k = `otp/${emailKey(email)}`;
  if (!emailOk(email)) return oops("Please check the email address.");
  const now = Date.now();
  if (!b.code) {
    if (!allow(`otp:${ip(req)}`, 8, 900)) return oops("Too many codes asked for. Please wait 15 minutes.", 429);
    const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
    let slow = false;
    await update<Otp>(k, (o) => { const sent = o.sent.filter((t) => now - t < 3_600_000); slow = sent.length >= 5; return slow ? null : { hash: hash(email, code), till: now + 10 * 60_000, tries: 0, sent: [...sent, now] }; }, () => ({ hash: "", till: 0, tries: 0, sent: [] }));
    if (slow) return oops("Too many codes asked for. Please try again in an hour.", 429);
    const ok = await sendMail(email, `${code} is your Proveo Clinics code`, `Your code is ${code}. It works for 10 minutes.\n\nIf you didn't ask for it, you can ignore this email. Nobody from Proveo will ever ask you for this code.`);
    if (!ok) return oops("We couldn't send the email. Please try again in a few minutes.", 502);
    // Test copies send no email, so the code is shown on the page.
    return json({ ok: true, ...(TEST ? { testCode: code } : {}) });
  }
  if (!allow(`otpc:${ip(req)}`, 30, 900)) return oops("Too many tries. Please wait 15 minutes.", 429);
  let good = false;
  // Every try is counted before it is compared, so a code can't be guessed by sending many at once.
  const o = await update<Otp>(k, (x) => (x.tries >= 5 || x.till < now ? null : { ...x, tries: x.tries + 1 }));
  if (o) good = same(o.hash, hash(email, String(b.code).replace(/\D/g, "")));
  if (!good) return oops(o ? "That code isn't right. Please check it." : (await read(k)) ? "This code has run out. Please ask for a new one." : "Please ask for a code first.");
  await update<Otp>(k, (x) => ({ ...x, till: 0 }));
  await signIn(email);
  return json({ ok: true, admin: isAdminEmail(email) });
}
