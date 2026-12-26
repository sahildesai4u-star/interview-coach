import { mine } from "@/lib/clinics";
import { APP_HOST, SUPPORT, TEST } from "@/lib/config";
import { render } from "@/lib/letters";
export const dynamic = "force-dynamic";
/** Test copies only: one email exactly as it is sent, for the frame in the test tools. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const m = TEST ? await mine((await params).id) : null, x = m?.c.outbox[Number(new URL(req.url).searchParams.get("n")) || 0];
  if (!x) return new Response("Not found", { status: 404 });
  return new Response(render(x.letter, { base: `https://${APP_HOST}`, support: SUPPORT }).html.replace("<head>", '<head><base target="_blank">'), { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox allow-popups" } });
}
