import { AiBusy, build, edit, type Picture } from "@/lib/ai";
import { change, clock, looks, mine, noteLook } from "@/lib/clinics";
import { readSite, siteUrl } from "@/lib/website";
import type { Site } from "@/lib/types";
import { access, isOn } from "@/lib/billing";
import { india } from "@/lib/rules";
import { TRADE } from "@/lib/trades";
import { oops, sameOrigin } from "@/lib/session";

export const maxDuration = 300;
/** AI steps one clinic may take in a day, and in all before its site is approved. */
const PER_DAY = 25, BEFORE_LIVE = 50;
/** What the AI never touches. If the clinic changes one of these while the AI is working, its change stays. */
const HAND = ["photo", "logo", "photos", "map", "phone", "whatsapp", "reviews", "links", "corners", "clock", "first", "langs", "order", "hidden", "ask", "praise"] as const;

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return oops("Please reload the page and try again.", 403);
  const { id } = await params, m = await mine(id);
  if (!m) return oops("Please sign in again.", 401);
  if (Number(req.headers.get("content-length") || 0) > 4_300_000) return oops("The photos are too large. Please send fewer.");
  const b = (await req.json().catch(() => ({}))) as { mode?: string; text?: string; pictures?: { type?: string; data?: string }[]; website?: string; own?: boolean };
  const text = String(b.text || "").trim();
  const pictures = (Array.isArray(b.pictures) ? b.pictures : []).slice(0, 3).filter((p): p is Picture => ["image/jpeg", "image/png", "image/webp"].includes(String(p.type)) && /^[A-Za-z0-9+/]+=*$/.test(String(p.data)) && String(p.data).length < 1_900_000);
  const web = b.mode !== "edit" && b.website ? siteUrl(String(b.website).slice(0, 300)) : null;
  if (b.website && !web) return oops("This website address can't be read. Please check it, or leave it out.");
  if (web && b.own !== true) return oops("Please tick that this website is your own.");
  if (text.length < (b.mode === "edit" ? 3 : 0) && !pictures.length) return oops("Please write what to change.");
  const a = access(m.c, clock(m.c));
  if (isOn(m.c) && !a.open) return oops("The AI is available again once your plan is on.", 402);
  // Counted in storage before the AI starts, so sending the same request again always costs a step.
  let full = "";
  const c = await change(id, (x) => {
    const day = india(Date.now()).iso, today = x.ai.day === day ? x.ai.today : 0;
    full = today >= PER_DAY ? "You've used today's AI changes. You can still edit everything by hand, and the AI is back tomorrow." : !isOn(x) && x.ai.steps >= BEFORE_LIVE ? "The AI steps for a new site are used up. You can still edit by hand and send the site for approval." : "";
    return full ? null : { ...x, ai: { ...x.ai, day, today: today + 1, steps: x.ai.steps + 1 } };
  });
  if (!c) return oops(full || "Please try again.", 429);

  const enc = new TextEncoder();
  return new Response(new ReadableStream({
    async start(ctl) {
      const send = (o: unknown) => { try { ctl.enqueue(enc.encode(`${JSON.stringify(o)}\n`)); } catch { /* the page was closed; the result is still saved */ } };
      const beat = setInterval(() => send({ t: "wait" }), 5000);
      try {
        const page = web ? await readSite(web.toString()) : null;
        if (web && !page && text.length < 20 && !pictures.length) { send({ t: "error", error: "Your website couldn't be read. Please write a few lines instead, or send a photo of your price list." }); return; }
        const r = b.mode === "edit" ? await edit(c, text, pictures) : await build(c, text, pictures, (site, draw) => send({ t: "part", site, ...(draw ? { draw: true } : {}) }), page, await looks(c.trade, c.apply.area, c.id));
        // The designer may set the order of the page, unless the owner has moved something by hand meanwhile or before.
        const untouched = (x: Site) => (b.mode === "edit" ? JSON.stringify(x.order) === JSON.stringify(c.draft.order) : JSON.stringify(x.order) === JSON.stringify(TRADE[c.trade].sections));
        const saved = await change(id, (x) => ({ ...x, draft: { ...r.site, ...(Object.fromEntries(HAND.map((k) => [k, x.draft[k]])) as Partial<Site>), ...(untouched(x.draft) ? { order: r.site.order } : {}) }, ai: { ...x.ai, micro: x.ai.micro + r.cost } }));
        if (saved) await noteLook(saved);
        send({ t: "done", site: saved?.draft, ...("why" in r ? { why: r.why } : {}), ...("reply" in r ? { reply: r.reply, did: r.did } : { questions: r.questions, ...(web ? { read: page ? `${page.pages} ${page.pages === 1 ? "page" : "pages"} of ${page.host}` : "" } : {}) }) });
      } catch (e) {
        const busy = e instanceof AiBusy;
        if (!busy) console.error("AI step failed:", (e as Error).message.slice(0, 300));
        send({ t: "error", error: busy ? "The AI has reached its limit for today. You can edit by hand now, and it is back tomorrow." : "The AI couldn't finish. Nothing was changed. Please try once more." });
      } finally { clearInterval(beat); try { ctl.close(); } catch { /* already closed */ } }
    },
  }), { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}
