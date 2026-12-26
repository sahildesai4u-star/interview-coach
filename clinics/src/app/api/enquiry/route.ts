import { access } from "@/lib/billing";
import { bySlug, clock } from "@/lib/clinics";
import { addEnquiry } from "@/lib/requests";
import { india, phoneNumber, words } from "@/lib/rules";
import { choices } from "@/lib/say";
import { allow, ip, json, oops, sameOrigin } from "@/lib/session";
/** A visitor asks for a time. Only a name, a number and a time are taken: there is no box to write about an illness. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return oops("Please reload the page.", 403);
  if (!allow(`ask:${ip(req)}`, 6, 600)) return oops("Too many requests.", 429);
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  if (b.website) return json({ ok: true }); // filled in by a robot
  const c = await bySlug(String(b.slug)), name = words(b.name, 60), phone = phoneNumber(b.phone);
  if (!c || !c.live?.ask || !access(c, clock(c)).open) return oops("This clinic isn't taking requests here.", 404);
  if (name.length < 2 || !phone) return oops("Please check the name and number.");
  const day = choices(c.live.hours, clock(c), 10).find((d) => d.iso === b.day);
  if (!day || (!day.times.includes(String(b.time)) && !(day.iso === india(clock(c)).iso && /^\d\d:\d\d$/.test(String(b.time))))) return oops("Please pick another time.");
  return (await addEnquiry(c, { name, phone, day: day.iso, time: String(b.time), wa: b.wa === true, lang: b.lang === "mr" || b.lang === "hi" ? b.lang : "en" })) ? json({ ok: true }) : oops("Please call the clinic.", 429);
}
