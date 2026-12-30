import { bySlug, publicView } from "@/lib/clinics";
import { TEST } from "@/lib/config";
import { ownOf } from "@/lib/home";
export const dynamic = "force-dynamic";
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params, c = await bySlug(slug), open = Boolean(c && publicView(c)?.open && !TEST && !c.demo);
  return new Response(open ? `User-agent: *\nAllow: /\nSitemap: https://${ownOf(c!)}/sitemap.xml\n` : "User-agent: *\nDisallow: /\n", { headers: { "Content-Type": "text/plain", "X-Proveo-Site": c?.slug ?? slug } });
}
