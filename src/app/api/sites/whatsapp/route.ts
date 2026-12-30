import { fromMeta } from "@/lib/requests";
import { same } from "@/lib/session";
export const maxDuration = 300;
/** Meta checks once that this address is ours, with a word that only we and the app's settings know. */
export function GET(req: Request) {
  const q = new URL(req.url).searchParams, word = (process.env.WHATSAPP_VERIFY_WORD || "").trim();
  return word && q.get("hub.mode") === "subscribe" && same(q.get("hub.verify_token") || "", word) ? new Response(q.get("hub.challenge") || "") : new Response("Not found", { status: 404 });
}
export async function POST(req: Request) {
  const status = await fromMeta(await req.text(), req.headers.get("x-hub-signature-256") || "");
  return Response.json({ ok: status === 200 }, { status });
}
