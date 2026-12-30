// One app, many addresses. proveo.in is where businesses register, sign in and build. Any other name under it that reaches us
// is one business, and there only that business's own pages answer: nothing of the builder opens on a customer's address.
export type Way = { go: "next" } | { go: "away"; to: string } | { go: "show"; path: string } | { go: "none" };
/** Addresses whose page was drawn by hand: clinics/hand/<name>.html. The builder can't give these names out. */
export const HAND = ["teethandtots"];
export const TEST_TAIL = "-proveo.vercel.app";

export function wayFor(host: string, path: string, query: string, o: { root: string; app: string; preview: boolean }): Way {
  const h = host.toLowerCase().replace(/:\d+$/, "");
  // One address for each page, so search engines and bookmarks never see two.
  if (h === `www.${o.root}` || (h === `clinics.${o.root}` && h !== o.app)) return { go: "away", to: `https://${o.app}${path}${query}` };
  const slug = h !== o.app && h.endsWith(`.${o.root}`) ? h.slice(0, -o.root.length - 1) : o.preview && h.endsWith(TEST_TAIL) ? h.slice(0, -TEST_TAIL.length) : null;
  if (slug === null) {
    const hand = /^\/hand\/([a-z0-9-]+?)(-robots)?$/.exec(path)?.[1];
    if (hand && !o.preview) return HAND.includes(hand) ? { go: "away", to: `https://${hand}.${o.root}/` } : { go: "none" };
    // A business's pages have one address each. Under the builder's own address they show only on test copies.
    if (path.startsWith("/site/") && !o.preview) { const [, , s = "", ...rest] = path.split("/"); return /^[a-z0-9-]{3,40}$/.test(s) ? { go: "away", to: `https://${s}.${o.root}/${rest.join("/")}` } : { go: "none" }; }
    return { go: "next" };
  }
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) return { go: "none" };
  if (HAND.includes(slug)) {
    if (path === "/") return { go: "show", path: `/hand/${slug}` };
    if (path === "/robots.txt") return { go: "show", path: `/hand/${slug}-robots` };
    return path.startsWith(`/hosted/${slug}/`) ? { go: "next" } : { go: "none" };
  }
  const at = `/site/${slug}`;
  if (path === "/") return { go: "show", path: at };
  if (path === "/rates" || path === "/robots.txt" || path === "/sitemap.xml") return { go: "show", path: `${at}${path}` };
  // Test copies link to the longer form of the address too.
  if (path === at || path === `${at}/rates` || path.startsWith("/photo/") || path === "/api/enquiry") return { go: "next" };
  return { go: "show", path: `${at}/missing` };
}
