import { receive } from "@/lib/pay";
// Razorpay tells us here when a mandate is approved, charged, failing or cancelled.
export async function POST(req: Request) {
  const status = await receive(await req.text(), req.headers.get("x-razorpay-signature") || "", req.headers.get("x-razorpay-event-id") || "");
  return Response.json({ ok: status === 200 }, { status });
}
