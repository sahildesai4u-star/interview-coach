import { mine } from "@/lib/clinics";
import { confirm, practice, startAutopay, stopAutopay } from "@/lib/pay";
import { TEST } from "@/lib/config";
import { allow, json, oops, sameOrigin } from "@/lib/session";
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return oops("Please reload the page and try again.", 403);
  const { id } = await params, m = await mine(id);
  if (!m) return oops("Please sign in again.", 401);
  if (!allow(`plan:${id}`, 20, 300)) return oops("Please wait a few minutes and try again.", 429);
  const b = (await req.json().catch(() => ({}))) as Record<string, string>;
  // Only the clinic itself may agree to a payment. Proveo can stop one, never start one.
  const owner = m.c.email === m.who.email || TEST;
  if (b.act === "start") { if (!owner) return oops("Only the clinic can turn on Autopay.", 403); const r = await startAutopay(m.c); return "error" in r ? oops(r.error) : json(r); }
  if (b.act === "stop") { const e = await stopAutopay(m.c); return e ? oops(e, 409) : json({ ok: true }); }
  if (b.act === "confirm") return (await confirm(m.c, { payment: String(b.razorpay_payment_id), sub: String(b.razorpay_subscription_id), signature: String(b.razorpay_signature) })) ? json({ ok: true }) : oops("We couldn't confirm this yet. Please reload in a minute.");
  if (b.act === "practice-approve") return (await practice(id, "authenticated")) && (m.c.bill.startAt !== null || (await practice(id, "charged"))) ? json({ ok: true }) : oops("The practice bank didn't answer.");
  return oops("Unknown change.");
}
