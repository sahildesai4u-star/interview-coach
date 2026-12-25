import crypto from "node:crypto";
import { change, clock, enquiries, erase, markEnquiry, mine, saveDraft, submit } from "@/lib/clinics";
import { stopAutopay } from "@/lib/pay";
import { findings, india } from "@/lib/rules";
import { allow, json, oops, sameOrigin } from "@/lib/session";
import { saveFile } from "@/lib/store";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return oops("Please reload the page and try again.", 403);
  const { id } = await params, m = await mine(id);
  if (!m) return oops("Please sign in again.", 401);
  if (!allow(`clinic:${id}`, 120, 60)) return oops("Please wait a moment.", 429);
  const b = (await req.json().catch(() => ({}))) as { act?: string; site?: unknown; image?: string; enquiry?: string; what?: string; name?: string };
  switch (b.act) {
    case "save": {
      const c = await saveDraft(id, b.site);
      return c ? json({ site: c.draft, findings: findings(c.draft) }) : oops("This couldn't be saved. Please try again.", 409);
    }
    case "submit": {
      const day = india(clock(m.c)).iso;
      // The list carries the date it was last put up, so patients can see how fresh it is.
      await change(id, (c) => (JSON.stringify(c.draft.rates) !== JSON.stringify(c.live?.rates ?? null) ? { ...c, draft: { ...c.draft, ratesOn: c.draft.rates.length ? day : "" } } : null));
      const r = await submit(id);
      return "error" in r ? oops(r.error) : json({ went: r.went, status: r.c.status, site: r.c.draft });
    }
    case "photo": {
      // The browser has already redrawn the picture as a small WebP, which also drops its location data. Anything else is refused.
      const bytes = Buffer.from(String(b.image || "").replace(/^data:image\/webp;base64,/, ""), "base64");
      if (bytes.length < 200 || bytes.length > 900_000 || bytes.toString("latin1", 0, 4) !== "RIFF" || bytes.toString("latin1", 8, 12) !== "WEBP" || bytes.includes("EXIF")) return oops("Please pick a photo (JPG or PNG).");
      const name = crypto.randomBytes(16).toString("hex");
      await saveFile(`photo/${name}`, bytes, "image/webp");
      const c = await change(id, (x) => ({ ...x, draft: { ...x.draft, photo: name } }));
      return json({ site: c?.draft });
    }
    case "enquiry": {
      if (!["done", "open", "delete"].includes(String(b.what))) return oops("Unknown change.");
      await markEnquiry(id, String(b.enquiry), b.what as "done");
      return json({ list: await enquiries(m.c) });
    }
    case "erase": {
      if (m.who.admin && m.c.email !== m.who.email) return oops("Only the clinic can delete its site.", 403);
      if (String(b.name || "").trim().toLowerCase() !== m.c.slug) return oops("Type the address name exactly to delete the site.");
      if (["authenticated", "active", "pending", "halted", "paused"].includes(m.c.bill.status)) { const e = await stopAutopay(m.c); if (e) return oops(e); }
      await erase(m.c);
      return json({ ok: true });
    }
    default: return oops("Unknown change.");
  }
}
