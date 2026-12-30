import { readFile } from "@/lib/store";
/** A clinic's own photo. The name is long and random, so an unpublished photo can't be guessed. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const b = /^[a-z0-9]{20,40}$/.test(id) ? await readFile(`photo/${id}`) : null;
  if (!b) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(b), { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=86400, s-maxage=604800", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'" } });
}
