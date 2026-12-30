import { readFileSync } from "node:fs";
import { join } from "node:path";
import { HAND } from "@/lib/hosts";
// Sites drawn by hand rather than by the builder. Each is one finished page in clinics/hand, read while building and served as it is.
export const dynamic = "force-static", dynamicParams = false;
export const generateStaticParams = () => HAND.flatMap((name) => [{ name }, { name: `${name}-robots` }]);
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params, robots = name.endsWith("-robots"), slug = robots ? name.slice(0, -7) : name;
  const page = readFileSync(join(process.cwd(), "hand", `${slug}.html`), "utf8"), hidden = page.includes('name="robots" content="noindex');
  // Always open to crawlers: one that may not read the page would never see that it asks to be left out.
  if (robots) return new Response("User-agent: *\nAllow: /\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
  return new Response(page, { headers: { "Content-Type": "text/html; charset=utf-8", ...(hidden ? { "X-Robots-Tag": "noindex, nofollow" } : {}) } });
}
