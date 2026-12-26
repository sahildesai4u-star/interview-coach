import { turnOff } from "@/lib/account";
import { decide, load, securityMail, setSettings, write } from "@/lib/clinics";
import { json, oops, sameOrigin, session } from "@/lib/session";
export async function POST(req: Request) {
  if (!sameOrigin(req)) return oops("Please reload the page.", 403);
  const who = await session();
  if (!who?.admin) return oops("Not found", 404);
  const b = (await req.json().catch(() => ({}))) as { act?: string; id?: string; note?: string; seen?: string; price?: unknown; accepting?: unknown };
  if (b.act === "price") { const p = Number(b.price); if (!Number.isInteger(p) || p < 99 || p > 15000) return oops("Choose a price from ₹99 to ₹15,000. Above that, UPI asks for a PIN every month."); await setSettings({ priceInr: p, priceSet: true }); return json({ ok: true }); }
  if (b.act === "accepting") { await setSettings({ accepting: b.accepting === true }); return json({ ok: true }); }
  if (b.act && ["approve", "changes", "decline", "hold", "release"].includes(b.act)) {
    if (["changes", "decline", "hold"].includes(b.act) && String(b.note || "").trim().length < 5) return oops("Write a line that the clinic will read.");
    const c = await decide(String(b.id), b.act as "approve", String(b.note || ""), String(b.seen || ""));
    return c ? json({ ok: true }) : oops(b.act === "approve" ? "The clinic changed something after you opened this page. Reload it and look again." : "This can't be done now. Please reload the page.", 409);
  }
  if (b.act === "message") { const c = await write(String(b.id), "proveo", String(b.note || "")); return typeof c === "string" ? oops(c) : json({ ok: true }); }
  if (b.act === "second-off") { const c = await load(String(b.id)); if (!c) return oops("Not found", 404); await turnOff(c.email); await securityMail(c.email, "Proveo switched off your authenticator", "You asked us to do this because you couldn't sign in. Please set up the authenticator again when you can."); return json({ ok: true }); }
  return oops("Unknown change.");
}
