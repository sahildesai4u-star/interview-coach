import QR from "qrcode";
import { beginSecond, checkSecond, endOthers, newPaper, turnOff, turnOn } from "@/lib/account";
import { securityMail } from "@/lib/clinics";
import { TEST } from "@/lib/config";
import { allow, ip, isAdminEmail, json, oops, sameOrigin, session, signIn, waitingFor } from "@/lib/session";

const WHY = { wrong: "That code isn't right. Wait for the next one and try again.", locked: "Too many wrong codes. Please wait 15 minutes.", none: "The authenticator isn't on for this account." };
/** Everything about the authenticator: the second step of a sign-in, turning it on or off, and the paper codes. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return oops("Please reload the page and try again.", 403);
  if (!allow(`second:${ip(req)}`, 30, 900)) return oops("Too many tries. Please wait 15 minutes.", 429);
  const b = (await req.json().catch(() => ({}))) as { act?: string; code?: string }, code = String(b.code || "").slice(0, 20);
  if (b.act === "enter") {
    const w = await waitingFor();
    if (w.step !== "code") return oops("Please sign in again.", 401);
    const r = await checkSecond(w.email, code, { paper: true });
    if (r !== "ok" && r !== "paper") return oops(WHY[r]);
    await signIn(w.email, { second: true });
    if (r === "paper") await securityMail(w.email, "A paper code was used to sign in", "Someone signed in with one of the codes you wrote down. That code can't be used again.");
    return json({ ok: true, go: isAdminEmail(w.email) ? "/desk" : "/my" });
  }
  const who = await session();
  if (!who) return oops("Please sign in again.", 401);
  switch (b.act) {
    case "begin": {
      const s = await beginSecond(who.email);
      if (!s) return oops("The authenticator is already on.");
      return json({ secret: s.secret.replace(/(.{4})/g, "$1 ").trim(), link: s.link, qr: await QR.toString(s.link, { type: "svg", margin: 1, errorCorrectionLevel: "M" }) });
    }
    case "on": {
      const r = await checkSecond(who.email, code, { turnOn: true });
      if (r !== "ok") return oops(r === "paper" ? WHY.wrong : WHY[r]);
      const codes = await turnOn(who.email);
      await signIn(who.email, { second: true, admin: TEST && who.admin });
      await securityMail(who.email, "Your authenticator is on", "From now on, signing in also asks for a code from your authenticator app.");
      return json({ codes });
    }
    case "codes": case "off": {
      const r = await checkSecond(who.email, code, { paper: b.act === "off" });
      if (r !== "ok" && r !== "paper") return oops(WHY[r]);
      if (b.act === "codes") return json({ codes: await newPaper(who.email) });
      await turnOff(who.email);
      await signIn(who.email, { admin: TEST && who.admin });
      await securityMail(who.email, "Your authenticator is off", "Signing in now needs only Google or a code sent to your email.");
      return json({ ok: true });
    }
    case "others": await endOthers(who.email); await signIn(who.email, { second: who.second, admin: TEST && who.admin }); return json({ ok: true });
    default: return oops("Unknown change.");
  }
}
