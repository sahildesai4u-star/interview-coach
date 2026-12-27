import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { requireAdmin } from "@/lib/admin";
import { interviewWeeks, websiteWeeks } from "@/lib/admin/numbers";
import { overview } from "@/lib/websites";
import type { Overview } from "@/lib/websites-types";

/** Last week and this week as one picture, to keep or to send to someone. It holds counts only, nobody's name. */
export async function GET(req: Request) {
  const ctx = await requireAdmin();
  if (!ctx) return new Response("Not found", { status: 404 });
  const web = new URL(req.url).searchParams.get("side") === "websites", o = web ? await overview() : null;
  if (o && "error" in o) return new Response(o.error, { status: 503 });
  const w = web ? websiteWeeks(o as Overview, 8) : await interviewWeeks(ctx.admin, 8), look = web ? { band: "#0a2a7a", mark: "#ffc91f", bar: "#1d50c2" } : { band: "#14213d", mark: "#e8f55c", bar: "#2d4a86" };
  const show = w.metrics.filter((m) => (web ? ["income", "paying", "applied", "approved", "opened", "interest"] : ["income", "visits", "signups", "started", "finished", "ai"]).includes(m.key)), f = (n: number, money?: boolean) => `${money ? "Rs " : ""}${n.toLocaleString("en-IN")}`;
  const font = (n: string) => readFile(path.join(process.cwd(), "src/lib/gussa/fonts", n)), [text, display] = await Promise.all([font("AnekLatin-Text.ttf"), font("AnekLatin-Display.ttf")]);
  return new ImageResponse(
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: "#eef1f5", color: "#14213d", fontFamily: "text" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", background: look.band, color: "#fff", padding: "44px 56px 34px" }}>
        <div style={{ display: "flex", flexDirection: "column" }}><div style={{ display: "flex", fontFamily: "display", fontSize: 58, lineHeight: 1 }}>{web ? "Websites" : "Interviews"}</div><div style={{ display: "flex", fontSize: 28, marginTop: 12, opacity: 0.8 }}>{`Week of ${w.labels.at(-1)}, so far`}</div></div>
        <div style={{ display: "flex", fontFamily: "display", fontSize: 40 }}>proveo</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", padding: "18px 56px 0", flex: 1 }}>
        {show.map((m) => { const top = Math.max(1, ...m.values); return (
          <div key={m.key} style={{ display: "flex", alignItems: "center", borderBottom: "2px solid #d7dde6", padding: "26px 0" }}>
            <div style={{ display: "flex", flexDirection: "column", width: 400 }}><div style={{ display: "flex", fontSize: 31 }}>{m.label}</div><div style={{ display: "flex", fontSize: 24, color: "#59647a" }}>{`last week ${f(m.values.at(-2) || 0, m.money)}`}</div></div>
            <div style={{ display: "flex", width: 240, justifyContent: "flex-end", fontFamily: "display", fontSize: 52 }}>{f(m.values.at(-1) || 0, m.money)}</div>
            <div style={{ display: "flex", flex: 1, justifyContent: "flex-end", alignItems: "flex-end", height: 72, gap: 7 }}>{m.values.map((v, i) => <div key={i} style={{ display: "flex", width: 27, height: Math.max(3, (v / top) * 72), background: i === m.values.length - 1 ? look.mark : look.bar, borderRadius: "5px 5px 0 0", border: i === m.values.length - 1 ? "2px solid #14213d" : "0px solid #fff" }} />)}</div>
          </div>); })}
      </div>
      <div style={{ display: "flex", padding: "0 56px 32px", fontSize: 23, color: "#59647a" }}>Bars show the last 8 weeks. The last one is this week, still filling up.</div>
    </div>,
    { width: 1080, height: 1080, fonts: [{ name: "text", data: text, weight: 500 }, { name: "display", data: display, weight: 800 }], headers: { "Cache-Control": "private, no-store" } },
  );
}

export const maxDuration = 300;
