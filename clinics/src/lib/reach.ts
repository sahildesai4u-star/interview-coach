import { addressOf, ON_NETLIFY, TEST } from "./config";
/** Netlify's free plan has no automatic addresses: each business's name is added by hand, once its site is approved. */
export const BY_HAND = ON_NETLIFY && !TEST;
/** Does this business's own address already open here? Its free days must not start before it does. */
export async function answers(slug: string): Promise<boolean> {
  if (!BY_HAND) return true;
  try {
    const r = await fetch(`https://${addressOf(slug)}/robots.txt`, { cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(6000) });
    return r.headers.get("x-proveo-site") === slug;
  } catch { return false; }
}
