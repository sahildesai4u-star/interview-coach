import { notFound } from "next/navigation";
import { PRACTICE } from "@/lib/practice/flag";
export const metadata = { title: "On a phone", robots: { index: false } };
/** Practice copies only: any page of this test site inside a frame as wide as a phone. */
export default async function Phone({ searchParams }: { searchParams: Promise<{ at?: string; w?: string }> }) {
  if (!PRACTICE) notFound();
  const { at = "/admin", w } = await searchParams, to = /^\/(?!\/)/.test(at) ? at : "/admin", width = Math.min(900, Math.max(320, Number(w) || 384));
  return <main style={{ minHeight: "100dvh", display: "grid", placeItems: "center", background: "#c9d1dc" }}><iframe src={to} title="Page at phone width" style={{ width, height: "min(880px, 96dvh)", border: "8px solid #14213d", borderRadius: 30, background: "#fff" }} /></main>;
}
