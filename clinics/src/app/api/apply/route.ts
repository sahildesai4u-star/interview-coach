import { apply } from "@/lib/clinics";
import { phoneNumber, slugify, words } from "@/lib/rules";
import { allow, ip, json, oops, sameOrigin, session } from "@/lib/session";
export async function POST(req: Request) {
  if (!sameOrigin(req)) return oops("Please reload the page and try again.", 403);
  const who = await session();
  if (!who) return oops("Please confirm your email first.", 401);
  if (!allow(`apply:${ip(req)}`, 5, 3600)) return oops("Too many applications from here. Please try again in an hour.", 429);
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const a = { clinic: words(b.clinic, 70), doctor: words(b.doctor, 70), kind: words(b.kind, 60), area: words(b.area, 70), phone: phoneNumber(b.phone), role: words(b.role, 40) };
  if (a.clinic.length < 3) return oops("Please write the clinic's name.");
  if (!a.doctor || !a.kind || !a.area) return oops("Please fill in the doctor, the kind of clinic and the area.");
  if (!a.phone) return oops("Please check the phone number. It needs 10 digits.");
  if (b.allowed !== true) return oops("Please confirm that you may apply for this clinic.");
  const c = await apply(who.email, slugify(words(b.slug, 40)), a);
  return typeof c === "string" ? oops(c) : json({ id: c.id });
}
