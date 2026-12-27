import { bankCheck, receive } from "@/lib/pay";
import { allow, ip, json, oops } from "@/lib/session";
// Razorpay tells us here when a mandate is approved, charged, failing or cancelled.
export async function POST(req: Request) {
  const status = await receive(await req.text(), req.headers.get("x-razorpay-signature") || "", req.headers.get("x-razorpay-event-id") || "");
  return Response.json({ ok: status === 200 }, { status });
}
// For us, after a release: are the keys and the webhook's secret right? Never a key, a name or an amount.
export async function GET(req: Request) {
  if (!allow(`bank:${ip(req)}`, 10, 60)) return oops("Please wait a minute.", 429);
  return json(await bankCheck());
}
