import { addInterest, contactOk } from "@/lib/clinics";
import { brake } from "@/lib/brake";
import { lines, words } from "@/lib/rules";
import { TRADES_OK } from "@/lib/trades";
import { WHEN } from "@/lib/types";
import { allow, ip, json, oops, sameOrigin } from "@/lib/session";
/** Someone would like a website and isn't ready to build it. No sign-in, and works while applications are closed. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return oops("Please reload the page and try again.", 403);
  if (!allow(`interest:${ip(req)}`, 6, 3600)) return oops("Too many notes from here. Please try again in an hour.", 429);
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  if (b.website) return json({ ok: true }); // filled in by a robot
  const trade = TRADES_OK(b.trade), name = words(b.name, 60), area = words(b.area, 70), at = contactOk(words(b.contact, 120)), kind = words(b.kind, 60);
  if (!trade) return oops("Please pick what you run.");
  if (trade === "other" && kind.length < 3) return oops("Please write what you do, in a word or two.");
  if (name.length < 2) return oops("Please write your name.");
  if (!at) return oops("Please give an email address or a 10-digit mobile number.");
  if (!(await brake("interest", ip(req), 12))) return oops("Too many notes from here today. Please write to support@proveo.in.", 429);
  const made = await addInterest({ trade, kind, name, business: words(b.business, 70), area, ...at, when: WHEN.find((x) => x === b.when) ?? "now", note: lines(b.note, 400) });
  return made ? json({ ok: true, mail: Boolean(at.email) }) : oops("We have a lot of notes today. Please write to support@proveo.in.", 429);
}
