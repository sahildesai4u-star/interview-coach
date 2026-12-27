import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { adminGate, logAdminAction } from "@/lib/admin";
import { ownPage } from "@/lib/admin/own-page";
import { begin, check, dropPass, endOthers, givePass, newPaper, turnOff, turnOn } from "@/lib/second";
import { mailTeam } from "@/lib/alerts";

// The authenticator: setting it up, answering it, and changing it later. It answers only a signed-in admin.
const no = (error: string, status = 400) => NextResponse.json({ error }, { status });
const SAY = { wrong: "This code isn't right. Codes change every 30 seconds, so try the newest one.", locked: "Too many wrong codes. Please wait 15 minutes and try again.", none: "Please set up the authenticator first." } as const;

export async function POST(req: Request) {
  if (!ownPage(req)) return no("Please reload the page.", 403);
  const g = await adminGate();
  if (g.step === "out" || g.step === "no") return no("Please sign in again.", 401);
  const b = (await req.json().catch(() => ({}))) as { act?: string; code?: string }, code = String(b.code || "").slice(0, 20), id = g.user.id, email = g.user.email || "admin";
  const log = (action: string) => logAdminAction(g.admin, { adminId: id, action });
  const wrong = async (r: "wrong" | "locked" | "none") => { if (r === "locked") { await log("second_locked"); void mailTeam("Proveo admin: too many wrong codes", [`Someone typed 5 wrong authenticator codes for ${email}. That sign-in is locked for 15 minutes.`, "If it wasn't you, change your sign-in password now."]); } return no(SAY[r]); };

  if (b.act === "enter" && g.step === "code") { const r = await check(id, code, { paper: true }); if (r !== "ok" && r !== "paper") return wrong(r); await givePass(id); return NextResponse.json({ ok: true, paper: r === "paper" }); }
  // Setting one up is open only to an admin who has none yet.
  if (b.act === "begin" && !g.state.second?.on) { const x = await begin(id, email); return x ? NextResponse.json({ secret: x.secret, qr: await QRCode.toString(x.link, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#14213d", light: "#0000" } }) }) : no("It is already on."); }
  if (b.act === "on" && !g.state.second?.on) { const r = await check(id, code, { turnOn: true }); if (r !== "ok") return wrong(r === "paper" ? "wrong" : r); const paper = await turnOn(id); await givePass(id); await log("second_on"); return NextResponse.json({ ok: true, paper }); }
  // The rest needs someone who is fully in, and a fresh code again.
  if (g.step !== "in") return no("Please type your code first.", 401);
  if (b.act === "leave") { await dropPass(); return NextResponse.json({ ok: true }); }
  if (b.act === "others") { await endOthers(id); await givePass(id); await log("signed_others_out"); return NextResponse.json({ ok: true, say: "Every other browser is signed out of the admin" }); }
  if (b.act === "paper" || b.act === "new-phone") {
    const r = await check(id, code, { paper: b.act === "new-phone" }); if (r !== "ok" && r !== "paper") return wrong(r);
    if (b.act === "paper") { const paper = await newPaper(id); await log("second_paper"); return NextResponse.json({ ok: true, paper }); }
    await turnOff(id); await dropPass(); await log("second_off"); return NextResponse.json({ ok: true, go: "/second-step" });
  }
  return no("Unknown step. Please reload the page.");
}

export const maxDuration = 300;
