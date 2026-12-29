import { apply } from "@/lib/clinics";
import { brake } from "@/lib/brake";
import { phoneNumber, slugify, words } from "@/lib/rules";
import { TRADE, TRADES_OK } from "@/lib/trades";
import { allow, ip, json, oops, sameOrigin, session } from "@/lib/session";
export async function POST(req: Request) {
  if (!sameOrigin(req)) return oops("Please reload the page and try again.", 403);
  const who = await session();
  if (!who) return oops("Please confirm your email first.", 401);
  if (!allow(`apply:${ip(req)}`, 5, 3600)) return oops("Too many applications from here. Please try again in an hour.", 429);
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const trade = TRADES_OK(b.trade);
  if (!trade) return oops("Please pick what you run.");
  const a = { clinic: words(b.clinic, 70), doctor: words(b.doctor, 70), kind: words(b.kind, 60), area: words(b.area, 70), phone: phoneNumber(b.phone), role: words(b.role, 40) };
  if (a.clinic.length < 3) return oops("Please write the name on your board.");
  if (!a.doctor || !a.kind || !a.area) return oops(`Please fill in the ${TRADE[trade].head.toLowerCase()}, the kind and the area.`);
  if (!a.phone) return oops("Please check the phone number. It needs 10 digits.");
  if (b.allowed !== true) return oops("Please confirm that you may apply for this business.");
  if (!(await brake("apply", who.email, 8))) return oops("Too many applications today. Please try again tomorrow.", 429);
  const c = await apply(who.email, slugify(words(b.slug, 40)), a, trade);
  return typeof c === "string" ? oops(c) : json({ id: c.id });
}
