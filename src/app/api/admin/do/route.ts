import { NextResponse } from "next/server";
import { adminGate } from "@/lib/admin";
import { ACTS } from "@/lib/admin/acts";
import { Refuse } from "@/lib/admin/refuse";
import { ownPage } from "@/lib/admin/own-page";
import { noteError } from "@/lib/watch";

export const maxDuration = 300;
export async function POST(req: Request) {
  if (!ownPage(req) || !(req.headers.get("content-type") || "").startsWith("application/json")) return NextResponse.json({ error: "Please reload the page." }, { status: 403 });
  const g = await adminGate();
  if (g.step !== "in") return NextResponse.json({ error: "Please sign in again.", go: g.step === "setup" || g.step === "code" ? "/second-step" : "/login?next=/admin" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>, act = typeof body.act === "string" && Object.hasOwn(ACTS, body.act) ? ACTS[body.act] : null;
  if (!act) return NextResponse.json({ error: "Unknown change. Please reload the page." }, { status: 400 });
  if (act.super && g.level !== "super") return NextResponse.json({ error: "Only a full admin can do this." }, { status: 403 });
  try { return NextResponse.json((await act.run(g, body, req)) || {}); }
  catch (e) {
    if (e instanceof Refuse) return NextResponse.json({ error: e.message }, { status: 400 });
    console.error("Admin change failed", body.act, (e as Error).message);
    noteError(`admin:${body.act}`, "Something in the admin didn't work", `${body.act}: ${(e as Error).message}`);
    return NextResponse.json({ error: "This didn't work. Please try again." }, { status: 500 });
  }
}
