import { allow, ip, oops } from "@/lib/session";
export const dynamic = "force-dynamic";
const HOSTS = new Set(["proveo.in", "proveo-in.netlify.app"]);
/**
 * Do calls to the interview site at this address still arrive there, with what they carry? (lib/moved.ts passes them on.)
 * Sends two calls that can change nothing: a payment notice without a signature, and an enquiry whose email address is wrong.
 * "refused" for the notice and a remark about the email address for the enquiry mean that both arrived whole.
 */
export async function GET(req: Request) {
  const host = (req.headers.get("x-forwarded-host") || req.headers.get("host") || "").toLowerCase();
  if (!HOSTS.has(host)) return new Response("Not found", { status: 404 });
  if (!allow(`passed:${ip(req)}`, 4, 60)) return oops("Please wait a minute.", 429);
  const call = async (path: string, body: object) => {
    try {
      const r = await fetch(`https://${host}${path}`, { method: "POST", redirect: "manual", signal: AbortSignal.timeout(15000), headers: { "Content-Type": "application/json", Origin: `https://${host}` }, body: JSON.stringify(body) });
      return { status: r.status, says: (await r.text()).slice(0, 80) };
    } catch (e) { return { status: 0, says: (e as Error).name }; }
  };
  const [payment, enquiry] = await Promise.all([call("/api/webhooks/razorpay", { event: "check" }), call("/api/studio-enquiry", { name: "Check", email: "not-an-address", message: "Only a check" })]);
  const ok = payment.status === 400 && payment.says.includes("signature") && enquiry.status === 400 && enquiry.says.includes("email");
  return Response.json({ ok, payment, enquiry }, { headers: { "Cache-Control": "no-store" } });
}
