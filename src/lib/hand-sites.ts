import type { SiteRow } from "@/lib/websites-types";

/**
 * Pages drawn by hand and kept in the website builder's own files (HAND in clinics/src/lib/hosts.ts), not made by a business
 * in the builder. The builder has no record of them, so the admin's lists name them here. Nobody applied, pays or signs in
 * for them, and they count in no money or weekly figure.
 */
export type HandSite = { hand: true; id: string; name: string; address: string; url: string; trade: string; group: string; kind: string; area: string; state: "sample" | "open"; label: string; note: string; since: number; a: string; b: string };
export const HAND_SITES: HandSite[] = [
  { hand: true, id: "teethandtots", name: "Teeth and Tots", address: "teethandtots.proveo.in", url: "https://teethandtots.proveo.in", trade: "clinic", group: "Clinic or hospital", kind: "Children's and dental clinic", area: "Airoli", state: "sample", label: "Sample", note: "Hidden from Google", since: Date.parse("2026-12-29T06:27:00Z"), a: "#0f7c86", b: "#ffd9c7" },
];
export const isHand = (s: SiteRow | HandSite): s is HandSite => "hand" in s;
export const handFound = (low: string) => HAND_SITES.filter((x) => !low || [x.name, x.address, x.area, x.kind].join(" ").toLowerCase().includes(low));
