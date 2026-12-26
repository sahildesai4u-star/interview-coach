import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { googleMode } from "@/lib/google";
import { Pick } from "./pick";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Practice Google sign-in", robots: { index: false } };
/** Stands in for Google's own page on test copies that have no Google keys. */
export default async function Practice({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (googleMode() !== "practice") notFound();
  return (<main className="practice"><div><p className="ribbon">Practice sign-in. This is not Google</p><h1>Pick an account</h1><p>On the real site, Google’s own page opens here, and Google tells us only your email address.</p><Pick next={(await searchParams).next === "/register" ? "/register" : ""} /></div></main>);
}
