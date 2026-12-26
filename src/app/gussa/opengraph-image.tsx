import { linkCard } from "@/lib/gussa/card";

export const alt = "The Gussa Test: calm down an angry customer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  return linkCard(null);
}
