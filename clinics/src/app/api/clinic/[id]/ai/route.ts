import { AiBusy, build, edit, type Picture } from "@/lib/ai";
import { change, clock, mine } from "@/lib/clinics";
import { access } from "@/lib/billing";
import { india } from "@/lib/rules";
import { oops, sameOrigin } from "@/lib/session";

export const maxDuration = 300;
/** AI steps one clinic may take in a day, and in all before its site is approved. */
const PER_DAY = 25, BEFORE_LIVE = 50;

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return oops("Please reload the page and try again.", 403);
  const { id } = await params, m = await mine(id);
  if (!m) return oops("Please sign in again.", 401);
  if (Number(req.headers.get("content-length") || 0) > 4_300_000) return oops("The photos are too large. Please send fewer.");
  const b = (await req.json().catch(() => ({}))) as { mode?: string; text?: string; pictures?: { type?: string; data?: string }[] };
  const text = String(b.text || "").trim();
  const pictures = (Array.isArray(b.pictures) ? b.pictures : []).slice(0, 3).filter((p): p is Picture => ["image/jpeg", "image/png", "image/webp"].includes(String(p.type)) && /^[A-Za-z0-9+/]+=*$/.test(String(p.data)) && String(p.data).length < 1_900_000);
  if (text.length < (b.mode === "edit" ? 3 : 0) && !pictures.length) return oops("Please write what to change.");
  const a = access(m.c, clock(m.c));
  if (m.c.approvedAt && !a.open) return oops("The AI is available again once your plan is on.", 402);
  // Counted in storage before the AI starts, so sending the same request again always costs a step.
  let full = "";
  const c = await change(id, (x) => {
    const day = india(Date.now()).iso, today = x.ai.day === day ? x.ai.today : 0;
    full = today >= PER_DAY ? "You've used today's AI changes. You can still edit everything by hand, and the AI is back tomorrow." : !x.approvedAt && x.ai.steps >= BEFORE_LIVE ? "The AI steps for a new site are used up. You can still edit by hand and send the site for approval." : "";
    return full ? null : { ...x, ai: { ...x.ai, day, today: today + 1, steps: x.ai.steps + 1 } };
  });
  if (!c) return oops(full || "Please try again.", 429);

  const enc = new TextEncoder();
  return new Response(new ReadableStream({
    async start(ctl) {
      const send = (o: unknown) => { try { ctl.enqueue(enc.encode(`${JSON.stringify(o)}\n`)); } catch { /* the page was closed; the result is still saved */ } };
      const beat = setInterval(() => send({ t: "wait" }), 5000);
      try {
        const r = b.mode === "edit" ? await edit(c, text, pictures) : await build(c, text, pictures, (site) => send({ t: "part", site }));
        const saved = await change(id, (x) => ({ ...x, draft: { ...r.site, photo: x.draft.photo, map: x.draft.map, phone: x.draft.phone, whatsapp: x.draft.whatsapp }, ai: { ...x.ai, micro: x.ai.micro + r.cost } }));
        send({ t: "done", site: saved?.draft, ...("reply" in r ? { reply: r.reply, did: r.did } : { questions: r.questions }) });
      } catch (e) {
        const busy = e instanceof AiBusy;
        if (!busy) console.error("AI step failed:", (e as Error).message.slice(0, 300));
        send({ t: "error", error: busy ? "The AI has reached its limit for today. You can edit by hand now, and it is back tomorrow." : "The AI couldn't finish. Nothing was changed. Please try once more." });
      } finally { clearInterval(beat); try { ctl.close(); } catch { /* already closed */ } }
    },
  }), { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}
