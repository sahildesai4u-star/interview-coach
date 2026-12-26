import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { clock, mine } from "@/lib/clinics";
import { waReady } from "@/lib/requests";
import { DraftFrame } from "./frame";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Preview", robots: { index: false } };
/** The unpublished site, only for its owner and for Proveo. The builder shows it in a frame and sends it changes as they happen. */
export default async function Draft({ params }: { params: Promise<{ id: string }> }) {
  const m = await mine((await params).id);
  if (!m) notFound();
  return <DraftFrame first={m.c.draft} slug={m.c.slug} now={clock(m.c)} wa={waReady(m.c)} />;
}
