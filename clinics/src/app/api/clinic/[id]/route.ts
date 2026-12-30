import crypto from "node:crypto";
import { change, clock, date, erase, mine, saveDraft, submit, talkOut, turnOn, write } from "@/lib/clinics";
import { brake } from "@/lib/brake";
import { changeWa, clinicAnswers, enquiries, markEnquiry, setWa } from "@/lib/requests";
import { checkDomain, dropDomain, mayCheck, setDomain } from "@/lib/domains";
import { lookUp } from "@/lib/maps";
import { stopAutopay } from "@/lib/pay";
import { findings, india, phoneNumber } from "@/lib/rules";
import type { Lang, Site } from "@/lib/types";
import { dayName } from "@/lib/workdays";
import { allow, json, oops, sameOrigin } from "@/lib/session";
import { remove, saveFile } from "@/lib/store";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return oops("Please reload the page and try again.", 403);
  const { id } = await params, m = await mine(id);
  if (!m) return oops("Please sign in again.", 401);
  if (!allow(`clinic:${id}`, 120, 60)) return oops("Please wait a moment.", 429);
  const b = (await req.json().catch(() => ({}))) as { act?: string; site?: unknown; image?: string; enquiry?: string; what?: string; name?: string; text?: string; link?: string; place?: string; number?: string; lang?: string; on?: boolean; to?: string; domain?: string };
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
      return "error" in r ? oops(r.error) : json({ went: r.went, status: r.c.status, site: r.c.draft, due: r.c.status === "review" && r.c.dueBy ? dayName(r.c.dueBy) : "" });
    }
    case "turn-on": {
      // The free days start here, so only the clinic itself may press it.
      if (m.c.email !== m.who.email) return oops("Only the owner can turn the site on.", 403);
      const r = await turnOn(id);
      return "error" in r ? oops(r.error, 409) : json({ until: r.c.trialEndsAt, day: r.c.trialEndsAt ? date(r.c.trialEndsAt) : "" });
    }
    case "photo": {
      // The browser has already redrawn the picture as a small WebP, which also drops its location data. Anything else is refused.
      const bytes = Buffer.from(String(b.image || "").replace(/^data:image\/webp;base64,/, ""), "base64");
      if (bytes.length < 200 || bytes.length > 900_000 || bytes.toString("latin1", 0, 4) !== "RIFF" || bytes.toString("latin1", 8, 12) !== "WEBP" || bytes.includes("EXIF")) return oops("Please pick a photo (JPG or PNG).");
      const name = crypto.randomBytes(16).toString("hex");
      await saveFile(`photo/${name}`, bytes, "image/webp");
      // Where the picture goes: the main photo, the logo, the gallery, or one doctor's portrait.
      const to = String(b.to || "photo"), doc = /^doctor:([a-z0-9]{1,12})$/.exec(to)?.[1], item = /^rate:([a-z0-9]{1,12})$/.exec(to)?.[1];
      let ok = false;
      const c = await change(id, (x) => {
        const d: Site = structuredClone(x.draft);
        ok = true;
        if (to === "photo") d.photo = name; else if (to === "logo") d.logo = name;
        else if (to === "gallery" && d.photos.length < 12) d.photos.push({ id: name.slice(0, 8), file: name, caption: { en: "", mr: "", hi: "" } });
        else if (doc && d.doctors.some((y) => y.id === doc)) d.doctors = d.doctors.map((y) => (y.id === doc ? { ...y, photo: name } : y));
        else if (item && d.trade !== "clinic" && d.rates.some((y) => y.id === item)) d.rates = d.rates.map((y) => (y.id === item ? { ...y, photo: name } : y));
        else ok = false;
        return ok ? { ...x, draft: d } : null;
      }, name);
      if (!c) { await remove(`photo/${name}`).catch(() => null); return oops(to === "gallery" ? "The gallery holds 12 photos. Remove one first." : "Please try again."); }
      return json({ site: c.draft });
    }
    case "maps": {
      if (!allow(`maps:${id}`, 8, 600)) return oops("Please wait a few minutes before looking up another link.", 429);
      const r = await lookUp(String(b.link || "").slice(0, 2000));
      // Only the place's number is kept. The rest goes to the clinic's screen and is not stored.
      if ("found" in r && r.found.place) await change(id, (x) => ({ ...x, place: r.found.place }));
      return "error" in r ? oops(r.error) : json(r);
    }
    case "message": { const r = await write(id, m.who.admin && m.who.email !== m.c.email ? "proveo" : "clinic", String(b.text || "")); return typeof r === "string" ? oops(r) : json({ talk: talkOut(r) }); }
    case "domain-set": case "domain-check": case "domain-drop": {
      // Only the owner may say which domain is theirs. Proveo has its own way in the admin.
      if (m.c.email !== m.who.email) return oops("Only the owner can change the site’s own domain.", 403);
      if (b.act === "domain-drop") { const r = await dropDomain(id); return "error" in r ? oops(r.error, 409) : json({ domain: null }); }
      if (b.act === "domain-set" && (!allow(`domain:${id}`, 8, 3600) || !(await brake("domainset", id, 20)))) return oops("That is a lot of domains for one day. Please try again tomorrow.", 429);
      if (b.act === "domain-check" && (!allow(`domaincheck:${id}`, 10, 300) || !(await mayCheck(id)))) return oops("Please wait a few minutes before checking again. Changes to a domain take time to show.", 429);
      const r = b.act === "domain-set" ? await setDomain(id, String(b.domain ?? "").slice(0, 400)) : await checkDomain(id);
      return "error" in r ? oops(r.error, 409) : json({ domain: r.c.domain });
    }
    case "wa-number": {
      if (m.c.email !== m.who.email) return oops("Only the owner can choose where requests go.", 403);
      const n = phoneNumber(b.number), lang = (["en", "mr", "hi"].includes(String(b.lang)) ? b.lang : "en") as Lang;
      if (!n) return oops("Please check the number. It needs 10 digits.");
      if (!allow(`wa:${id}`, 6, 3600)) return oops("Please wait an hour before trying another number.", 429);
      const e = await setWa(id, n, lang);
      return e ? oops(e) : json({ ok: true });
    }
    case "wa-change": { if (m.c.email !== m.who.email) return oops("Only the owner can change this.", 403); const c = await changeWa(id, { ...(typeof b.on === "boolean" ? { on: b.on } : {}), ...(["en", "mr", "hi"].includes(String(b.lang)) ? { lang: b.lang as Lang } : {}) }); return json({ wa: c?.wa }); }
    case "answer": {
      if (m.c.email !== m.who.email) return oops("Only the owner can answer these.", 403);
      if (!/^(ok|call|other|at\.\d{4}-\d\d-\d\d\.\d{4})$/.test(String(b.what))) return oops("Unknown answer.");
      const s = await clinicAnswers(m.c, String(b.enquiry), String(b.what), true);
      return s ? json({ list: await enquiries(m.c) }) : oops("This request is no longer here.");
    }
    case "enquiry": {
      // The list that comes back holds customers' names and numbers, which are for the owner alone.
      if (m.c.email !== m.who.email) return oops("Only the owner can see and change requests.", 403);
      if (!["done", "open", "delete"].includes(String(b.what))) return oops("Unknown change.");
      await markEnquiry(id, String(b.enquiry), b.what as "done");
      return json({ list: await enquiries(m.c) });
    }
    case "erase": {
      if (m.who.admin && m.c.email !== m.who.email) return oops("Only the owner can delete this site.", 403);
      if (String(b.name || "").trim().toLowerCase() !== m.c.slug) return oops("Type the address name exactly to delete the site.");
      if (["authenticated", "active", "pending", "halted", "paused"].includes(m.c.bill.status)) { const e = await stopAutopay(m.c); if (e) return oops(e); }
      await erase(m.c);
      return json({ ok: true });
    }
    default: return oops("Unknown change.");
  }
}
