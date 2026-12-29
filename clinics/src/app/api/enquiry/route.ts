import { access } from "@/lib/billing";
import { bySlug, clock } from "@/lib/clinics";
import { addEnquiry } from "@/lib/requests";
import { india, personName, phoneNumber } from "@/lib/rules";
import { aboutOf } from "@/lib/about";
import { brake } from "@/lib/brake";
import { choices, meets } from "@/lib/say";
import { TRADE } from "@/lib/trades";
import { allow, ip, json, oops, sameOrigin } from "@/lib/session";
/** A visitor asks for a time. Only a name, a number, a time and picks from the site's own lists are taken: there is no box to write in. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return oops("Please reload the page.", 403);
  if (!allow(`ask:${ip(req)}`, 6, 600)) return oops("Too many requests.", 429);
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  if (b.website) return json({ ok: true }); // filled in by a robot
  const c = await bySlug(String(b.slug)), name = personName(b.name, 60), phone = phoneNumber(b.phone), s = c?.live;
  if (!c || !s?.ask || !access(c, clock(c)).open) return oops("This site isn't taking requests here.", 404);
  if (name.length < 2 || !phone) return oops("Please check the name and number.");
  if (!(await brake(`ask:${c.id}`, ip(req), 15))) return oops("Too many requests from here today. Please call us.", 429);
  const now = clock(c), batch = TRADE[s.trade].asks === "batch" ? s.batches.find((x) => x.id === b.batch && !x.full) : undefined;
  if (TRADE[s.trade].asks === "batch" && s.batches.length && !batch) return oops("Please pick a batch.");
  const day = (batch ? meets(batch, now, 8) : choices(s.hours, now, 10)).find((d) => d.iso === b.day);
  if (!day || (!day.times.includes(String(b.time)) && !(day.iso === india(now).iso && /^([01]\d|2[0-3]):[0-5]\d$/.test(String(b.time))))) return oops("Please pick another time.");
  const about = aboutOf(s, { picks: Array.isArray(b.picks) ? b.picks.map(String) : [], people: Number(b.people), area: String(b.area ?? ""), batch: batch?.id });
  return (await addEnquiry(c, { name, phone, day: day.iso, time: batch ? batch.from : String(b.time), wa: b.wa === true, lang: b.lang === "mr" || b.lang === "hi" ? b.lang : "en", ...(about ? { about } : {}), ...(batch ? { batch: batch.id } : {}) })) ? json({ ok: true }) : oops("Please call us.", 429);
}
