import { bySlug, publicView } from "@/lib/clinics";
import { addressOf } from "@/lib/config";
export const dynamic = "force-dynamic";
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params, c = await bySlug(slug);
  if (!c || !publicView(c)?.open) return new Response("Not found", { status: 404 });
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://${addressOf(slug)}/</loc></url></urlset>`, { headers: { "Content-Type": "application/xml" } });
}
