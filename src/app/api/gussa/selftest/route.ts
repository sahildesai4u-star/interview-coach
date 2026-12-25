// TEMPORARY, private preview only: plays a scripted call through the real API so the timing, scoring and cost can be checked.
import { POST } from "../route";
export const maxDuration = 120;
export async function GET(req: Request) {
  if (process.env.VERCEL_ENV !== "preview") return new Response("Not found", { status: 404 });
  const q = new URL(req.url).searchParams;
  (globalThis as unknown as { __gussa?: unknown }).__gussa = { model: q.get("m") || undefined, think: q.has("think"), effort: q.get("effort") || undefined };
  const cpu0 = process.cpuUsage();
  const call = async (o: unknown) => {
    const t = Date.now();
    const res = await POST(new Request(req.url, { method: "POST", headers: req.headers, body: JSON.stringify(o) }));
    if (!(res.headers.get("content-type") || "").includes("ndjson")) return { json: await res.json(), ms: Date.now() - t, events: [] as [number, Record<string, unknown>][] };
    const events: [number, Record<string, unknown>][] = [];
    let buf = "";
    const dec = new TextDecoder();
    for await (const part of res.body as unknown as AsyncIterable<Uint8Array>) {
      buf += dec.decode(part, { stream: true });
      let n: number;
      while ((n = buf.indexOf("\n")) >= 0) { events.push([(Date.now() - t) / 1000, JSON.parse(buf.slice(0, n))]); buf = buf.slice(n + 1); }
    }
    return { json: null, ms: Date.now() - t, events };
  };
  const out: string[] = [];
  const begin = await call({ a: "start", caller: q.get("caller") || "verma", lang: q.get("lang") || "hinglish" });
  out.push(`start ${begin.ms}ms ${JSON.stringify({ ...begin.json, token: undefined })}`);
  let token = begin.json?.token;
  if (!token) return new Response(out.join("\n"));
  await new Promise((r) => setTimeout(r, Number(q.get("wait") || 5000)));
  let bytes = 0;
  const secs = (e: Record<string, unknown>) => { const a = String(e.audio || ""); bytes += a.length; return a ? (a.length * 0.75 / Number(e.rate)).toFixed(1) + "s sound" : "no sound"; };
  for (const l of q.getAll("l")) {
    const r = await call({ a: "turn", token, text: l });
    out.push(`YOU: ${l}`);
    let stop = false;
    for (const [t, e] of r.events) {
      const seg = e.seg as { show: string; say: string } | undefined;
      if (e.k === "seg") out.push(`  [${t}] ${secs(e)} | ${seg?.show} | ${seg?.say}`);
      else if (e.k === "end") { token = e.token; stop = Boolean(e.ended); out.push(`  [${t}] ended=${e.ended} heard=${e.heard || ""} ${JSON.stringify(e.x)}`); }
      else out.push(`  [${t}] ${JSON.stringify(e)}`);
    }
    if (stop) break;
  }
  const f = await call({ a: "finish", token });
  for (const [t, e] of f.events) {
    const line = e.line as { who: string; mark: number; seg: { show: string; say: string } } | undefined;
    if (e.k === "talk") out.push(`  [${t}] ${secs(e)} ${line?.who} (${line?.mark}) ${line?.seg.show} | ${line?.seg.say}`);
    else if (e.k === "marks") out.push(`  [${t}] marks ${JSON.stringify(e.marks)}`);
    else out.push(`  [${t}] ${JSON.stringify(e, null, 1)}`);
  }
  const cpu = process.cpuUsage(cpu0);
  out.push(`cpu seconds ${((cpu.user + cpu.system) / 1e6).toFixed(1)}`);
  out.push(`sound on the wire ${Math.round(bytes / 1000)} KB`);
  return new Response(out.join("\n"), { headers: { "content-type": "text/plain; charset=utf-8" } });
}
