// One app, many addresses. proveo.in is where businesses register, sign in and build. Any other name under it that reaches us
// is one business, and there only that business's own pages answer: nothing of the builder opens on a customer's address.
import { HOST_OK } from "./domain-rules.ts";
export type Way = { go: "next" } | { go: "away"; to: string } | { go: "show"; path: string } | { go: "none" };
/** Addresses whose page was drawn by hand: clinics/hand/<name>.html. The builder can't give these names out. */
export const HAND = ["teethandtots"];
export const TEST_TAIL = "-proveo.vercel.app";
/** Addresses of our hosts, where the builder itself may open: the live one, test copies and a developer's machine. */
const HOSTS = /(^|\.)(netlify\.app|vercel\.app)$|^[^.]*$|^[\d.]+$|^\[/;
/** A business's own domain stands in the page's address with _ for each dot, so it can never be taken for one of our short names. */
export const pathOf = (domain: string) => domain.replace(/\./g, "_"), domainIn = (part: string) => (part.includes("_") ? part.replace(/_/g, ".") : "");

export function wayFor(host: string, path: string, query: string, o: { root: string; app: string; preview: boolean }): Way {
  const h = host.toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
  // One address for each page, so search engines and bookmarks never see two.
  if (h === `www.${o.root}` || (h === `clinics.${o.root}` && h !== o.app)) return { go: "away", to: `https://${o.app}${path}${query}` };
  // A name that is neither ours nor our host's is a business's own domain. Whose it is, only the page can look up.
  if (h !== o.app && h !== o.root && !h.endsWith(`.${o.root}`) && !HOSTS.test(h)) {
    if (!HOST_OK.test(h)) return { go: "none" };
    // Every page has one address there too, without www.
    if (h.startsWith("www.")) return h.split(".").length > 2 ? { go: "away", to: `https://${h.slice(4)}${path}${query}` } : { go: "none" };
    return inside(`/site/${pathOf(h)}`, path);
  }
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
  return inside(`/site/${slug}`, path);
}
/** What answers on a business's address: its page, its price list, its pictures and its request form. Everything else is "not there". */
function inside(at: string, path: string): Way {
  if (path === "/") return { go: "show", path: at };
  if (path === "/rates" || path === "/robots.txt" || path === "/sitemap.xml") return { go: "show", path: `${at}${path}` };
  // Test copies link to the longer form of the address too.
  if (path === at || path === `${at}/rates` || path.startsWith("/photo/") || path === "/api/enquiry") return { go: "next" };
  return { go: "show", path: `${at}/missing` };
}
