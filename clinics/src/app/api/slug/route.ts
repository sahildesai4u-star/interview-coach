import { slugFree } from "@/lib/clinics";
import { slugify, slugProblem } from "@/lib/rules";
import { allow, ip, json, oops } from "@/lib/session";
/** Is an address free? Offers a few that are when it isn't. */
export async function GET(req: Request) {
  if (!allow(`slug:${ip(req)}`, 60, 60)) return oops("Please wait a moment.", 429);
  const u = new URL(req.url), s = slugify(u.searchParams.get("s") || ""), area = slugify(u.searchParams.get("area") || ""), trade = u.searchParams.get("trade") || "clinic";
  const problem = slugProblem(s);
  if (!problem && (await slugFree(s))) return json({ slug: s, free: true });
  const ideas = [area && `${s}-${area}`.slice(0, 32).replace(/-+$/, ""), trade !== "clinic" || /clinic|hospital|care|dental/.test(s) ? "" : `${s}-clinic`, trade === "clinic" ? `${s}-care` : "", trade !== "clinic" && !area ? `${s}-navi-mumbai`.slice(0, 32).replace(/-+$/, "") : ""].filter((x): x is string => Boolean(x) && !slugProblem(x as string));
  const free = (await Promise.all([...new Set(ideas)].slice(0, 3).map(async (x) => ((await slugFree(x)) ? x : "")))).filter(Boolean);
  return json({ slug: s, free: false, why: problem || "Someone else has this address.", ideas: free });
}
