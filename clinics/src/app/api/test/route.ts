import { TEST } from "@/lib/config";
import { clock, load, refresh, remind } from "@/lib/clinics";
import { choices } from "@/lib/say";
import { practice, travel } from "@/lib/pay";
import { addEnquiry, enquiries, practiceClear, practiceSay } from "@/lib/requests";
import { emailOk } from "@/lib/rules";
import { json, nextStop, oops, sameOrigin, session, signIn } from "@/lib/session";
import { TRADES_OK } from "@/lib/trades";
import { DEMO_EMAIL, seed, SEED_SLUGS, blank } from "@/lib/demo";
/** Test copies only: change role, move a clinic's clock, and play the bank. The public site answers "not found". */
export async function POST(req: Request) {
  if (!TEST) return oops("Not found", 404);
  if (!sameOrigin(req)) return oops("Please reload the page.", 403);
  const b = (await req.json().catch(() => ({}))) as { act?: string; id?: string; days?: number; event?: string; email?: string; next?: string; side?: string; eid?: string; press?: string; text?: string; lang?: string; trade?: string };
  const who = await session();
  if (b.act === "role-proveo") { await seed(); await signIn("approver@example.com", { admin: true, second: true }); return json({ ok: true, go: "/desk" }); }
  if (b.act === "role-clinic") { const id = await seed(); await signIn(DEMO_EMAIL, { second: true }); return json({ ok: true, go: `/c/${id}` }); }
  if (b.act === "blank") { const t = TRADES_OK(b.trade); if (!t) return oops("Pick a kind."); const id = await blank(t); await signIn(DEMO_EMAIL, { second: true }); return json({ ok: true, go: `/c/${id}` }); }
  if (b.act === "seed") { await practiceClear(await seed(true)); SEED_SLUGS.forEach(refresh); return json({ ok: true }); }
  if (b.act === "google") { const e = String(b.email || "").trim().toLowerCase(); if (!emailOk(e)) return oops("Please check the email address."); await signIn(e); const stop = await nextStop(e); return json({ ok: true, go: stop === "/my" && b.next === "/register" ? "/register?back=1" : stop }); }
  const c = await load(String(b.id));
  if (!c || !who || (!who.admin && who.email !== c.email)) return oops("Not found", 404);
  if (b.act === "travel") { const d = Number(b.days); if (!(d >= -400 && d <= 400)) return oops("Too far."); const x = await travel(c.id, d); if (x) await remind(x); return json({ ok: true }); }
  if (b.act === "bank" && ["charged", "pending", "halted", "cancelled"].includes(String(b.event))) { await practice(c.id, b.event as "charged"); const x = await load(c.id); if (x) await remind(x); return json({ ok: true }); }
  if (b.act === "wa") { await practiceSay(c, b.side === "patient" ? "patient" : "clinic", String(b.eid || ""), b.press ? { press: String(b.press) } : { text: String(b.text || "").slice(0, 200) }); return json({ ok: true }); }
  if (b.act === "wa-new") {
    // A made-up patient asks for the first free time that nobody has asked for yet.
    if (!c.live?.ask) return oops("This site isn't taking requests.");
    const taken = new Set((await enquiries(c)).map((x) => `${x.day}${x.time}`)), slot = choices(c.live.hours, clock(c), 10).flatMap((d) => d.times.map((time) => ({ day: d.iso, time }))).find((x) => !taken.has(`${x.day}${x.time}`));
    if (!slot) return oops("No free time is left in the coming days.");
    const n = taken.size % 4, lang = b.lang === "mr" || b.lang === "hi" ? b.lang : "en";
    await addEnquiry(c, { name: ["Meera Namuna", "Sameer Udaharan", "Farah Example", "Anil Sample"][n], phone: `+91000000002${n}`, ...slot, wa: true, lang });
    return json({ ok: true });
  }
  if (b.act === "wa-clear") { await practiceClear(c.id); return json({ ok: true }); }
  return oops("Unknown change.");
}
