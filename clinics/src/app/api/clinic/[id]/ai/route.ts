import { AiBusy, build, deadline, draw, edit, turnedAway, type Picture } from "@/lib/ai";
import { aiDown, change, clock, looks, mine, noteLook } from "@/lib/clinics";
import { readSite, siteUrl } from "@/lib/website";
import type { Clinic, Site } from "@/lib/types";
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
  // The second half of a first build. It belongs to a step that was counted already, and can be asked for once.
  if (b.mode === "draw") {
    let half: { told: string; unsure: boolean } | null = null;
    const c = await change(id, (x) => { half = x.ai.half && x.ai.half.till > Date.now() ? x.ai.half : null; return x.ai.half ? { ...x, ai: { ...x.ai, half: null } } : null; });
    if (!c || !half) return oops("The page has been drawn already. Please reload it.", 409);
    const { told, unsure } = half as { told: string; unsure: boolean };
    return answer(async (send) => {
      const r = await draw(c, told, unsure, (site) => send({ t: "part", site, draw: true }), await looks(c.trade, c.apply.area, c.id));
      const saved = await keep(id, c, r.site, r.cost, true);
      send({ t: "done", site: saved?.draft, why: r.why });
    });
  }
  const text = String(b.text || "").trim();
  const pictures = (Array.isArray(b.pictures) ? b.pictures : []).slice(0, 3).filter((p): p is Picture => ["image/jpeg", "image/png", "image/webp"].includes(String(p.type)) && /^[A-Za-z0-9+/]+=*$/.test(String(p.data)) && String(p.data).length < 1_900_000);
  const web = b.mode !== "edit" && b.website ? siteUrl(String(b.website).slice(0, 300)) : null;
  if (b.website && !web) return oops("This website address can't be read. Please check it, or leave it out.");
  if (web && b.own !== true) return oops("Please tick that this website is your own.");
  if (text.length < (b.mode === "edit" ? 3 : 0) && !pictures.length) return oops("Please write what to change.");
  if (m.c.status === "declined") return oops("This application was declined, so the AI is off. Please write to us.", 402);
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

  return answer(async (send) => {
        const till = deadline();
        const page = web ? await readSite(web.toString()) : null;
        if (web && !page && text.length < 20 && !pictures.length) { send({ t: "error", error: "Your website couldn't be read. Please write a few lines instead, or send a photo of your price list." }); return; }
        if (b.mode === "edit") {
          const r = await edit(c, text, pictures), saved = await keep(id, c, r.site, r.cost, false);
          send({ t: "done", site: saved?.draft, reply: r.reply, did: r.did });
          return;
        }
        const r = await build(c, text, pictures, (site) => send({ t: "part", site }), page, till);
        // The facts are safe now. The page asks for the drawing next, as a request of its own.
        const saved = await keep(id, c, r.site, r.cost, true, { till: Date.now() + 10 * 60_000, told: text.slice(0, 8000), unsure: pictures.length > 0 || Boolean(web) });
        send({ t: "half", site: saved?.draft, questions: r.questions, ...(web ? { read: page ? `${page.pages} ${page.pages === 1 ? "page" : "pages"} of ${page.host}` : "" } : {}) });
  });
}

/** Saves what the AI made, without touching what the owner changed by hand meanwhile. */
async function keep(id: string, was: Clinic, site: Site, cost: number, first: boolean, half: Clinic["ai"]["half"] = null) {
  // The designer may set the order of the page, unless the owner has moved something by hand meanwhile or before.
  const untouched = (x: Site) => JSON.stringify(x.order) === JSON.stringify(first ? TRADE[was.trade].sections : was.draft.order);
  const saved = await change(id, (x) => ({ ...x, draft: { ...site, ...(Object.fromEntries(HAND.map((k) => [k, x.draft[k]])) as Partial<Site>), ...(untouched(x.draft) ? { order: site.order } : {}) }, ai: { ...x.ai, micro: x.ai.micro + cost, half } }));
  if (saved) await noteLook(saved);
  return saved;
}

/** Sends news line by line while the work goes on, so that the page can show the site as it grows. */
function answer(work: (send: (o: unknown) => void) => Promise<void>) {
  const enc = new TextEncoder();
  return new Response(new ReadableStream({
    async start(ctl) {
      const send = (o: unknown) => { try { ctl.enqueue(enc.encode(`${JSON.stringify(o)}\n`)); } catch { /* the page was closed; the result is still saved */ } };
      const beat = setInterval(() => send({ t: "wait" }), 5000);
      try { await work(send); } catch (e) {
        const busy = e instanceof AiBusy, down = turnedAway(e);
        if (down) await aiDown((e as Error).message).catch(() => null);
        if (!busy) console.error("AI step failed:", (e as Error).message.slice(0, 300));
        send({ t: "error", error: busy ? "The AI has reached its limit for today. You can edit by hand now, and it is back tomorrow." : down ? "The AI isn't working right now. Nothing was changed, and we have been told. You can edit by hand until it is back." : "The AI couldn't finish. Nothing was changed. Please try once more." });
      } finally { clearInterval(beat); try { ctl.close(); } catch { /* already closed */ } }
    },
  }), { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}
