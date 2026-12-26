import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { clock, load, mine } from "@/lib/clinics";
import { lookOk } from "@/lib/look";
import { waReady } from "@/lib/requests";
import { DraftFrame } from "./frame";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Preview", robots: { index: false } };
/** The unpublished site, only for its owner and for Proveo. The builder shows it in a frame and sends it changes as they happen. Proveo's admin comes with a signed look instead of a sign-in. */
export default async function Draft({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ look?: string }> }) {
  const [{ id }, { look }] = await Promise.all([params, searchParams]), c = look ? (lookOk(id, look) ? await load(id) : null) : (await mine(id))?.c;
  if (!c) notFound();
  return <DraftFrame first={c.draft} slug={c.slug} now={clock(c)} wa={waReady(c)} />;
}
