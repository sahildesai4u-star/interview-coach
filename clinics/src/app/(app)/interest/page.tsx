import type { Metadata } from "next";
import Link from "next/link";
import { session } from "@/lib/session";
import { TRADES_OK } from "@/lib/trades";
import { Foot, Head } from "../chrome";
import { InterestForm } from "./form";
export const metadata: Metadata = { title: "Leave your name", description: "Would you like a website for your business, but not today? Leave your name and someone at Proveo writes or calls once, around the time you pick.", alternates: { canonical: "/interest" } };
export default async function InterestPage({ searchParams }: { searchParams: Promise<{ trade?: string }> }) {
  const [q, who] = await Promise.all([searchParams, session()]);
  return (<><Head who={who} /><main className="narrow split later"><div><h1>Not today? Leave your name</h1><p>No account and no payment. Someone at Proveo writes or calls once, around the time you pick. We don’t pass your details on. We delete them after a year.</p><p>Ready after all? <Link href="/register">Start building now</Link>.</p></div><InterestForm trade={TRADES_OK(q.trade) ?? "salon"} /></main><Foot /></>);
}
