import { linkCard } from "@/lib/gussa/card";
import { readChallenge } from "@/lib/gussa/token";

export const alt = "The Gussa Test: a score to beat";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  return linkCard(readChallenge((await params).code));
}
