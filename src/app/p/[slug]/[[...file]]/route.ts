import { allow, clientIp } from "@/lib/rate-limit";
import { unlistedFile } from "@/lib/unlisted";

export const dynamic = "force-dynamic";

// Keeps the page out of search results. It is left out of robots.txt on purpose, because that file is public.
const HIDDEN = { "X-Robots-Tag": "noindex, nofollow, noarchive, nosnippet, noimageindex" };

export async function GET(request: Request, { params }: { params: Promise<{ slug: string; file?: string[] }> }) {
  const { slug, file } = await params;
  const path = file?.join("/") || "index.html";
  const entry = await unlistedFile(slug, path, () => allow(`unlisted:${clientIp(request)}`, 60, 60));
  if (!entry) return new Response("Not found", { status: 404, headers: { ...HIDDEN, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });

  return new Response(new Uint8Array(entry.body), {
    headers: {
      ...HIDDEN,
      "Content-Type": entry.type,
      "Cache-Control": path === "index.html" ? "private, no-cache" : "private, max-age=31536000, immutable",
    },
  });
}
