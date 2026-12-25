import { TEST } from "@/lib/config";
import { load, refresh, remind } from "@/lib/clinics";
import { practice, travel } from "@/lib/pay";
import { json, oops, sameOrigin, session, signIn } from "@/lib/session";
import { DEMO_EMAIL, seed } from "@/lib/demo";
/** Test copies only: change role, move a clinic's clock, and play the bank. The public site answers "not found". */
export async function POST(req: Request) {
  if (!TEST) return oops("Not found", 404);
  if (!sameOrigin(req)) return oops("Please reload the page.", 403);
  const b = (await req.json().catch(() => ({}))) as { act?: string; id?: string; days?: number; event?: string; email?: string };
  const who = await session();
  if (b.act === "role-proveo") { await seed(); await signIn("approver@example.com", true); return json({ ok: true, go: "/desk" }); }
  if (b.act === "role-clinic") { const id = await seed(); await signIn(DEMO_EMAIL); return json({ ok: true, go: `/c/${id}` }); }
  if (b.act === "seed") { await seed(true); ["sunrise-family", "patang-children", "setu-physio"].forEach(refresh); return json({ ok: true }); }
  const c = await load(String(b.id));
  if (!c || !who || (!who.admin && who.email !== c.email)) return oops("Not found", 404);
  if (b.act === "travel") { const d = Number(b.days); if (!(d >= -400 && d <= 400)) return oops("Too far."); const x = await travel(c.id, d); if (x) await remind(x); return json({ ok: true }); }
  if (b.act === "bank" && ["charged", "pending", "halted", "cancelled"].includes(String(b.event))) { await practice(c.id, b.event as "charged"); const x = await load(c.id); if (x) await remind(x); return json({ ok: true }); }
  return oops("Unknown change.");
}
