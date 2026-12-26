import type { Metadata } from "next";
import Link from "next/link";
import { settings } from "@/lib/clinics";
import { session } from "@/lib/session";
import { TRADES_OK } from "@/lib/trades";
import { Foot, Head } from "../chrome";
import { InterestForm } from "./form";
export const metadata: Metadata = { title: "Leave your name", description: "Would you like a website for your business, but not today? Leave your name and someone at Proveo writes or calls once, around the time you pick.", alternates: { canonical: "/interest" } };
export default async function InterestPage({ searchParams }: { searchParams: Promise<{ trade?: string; name?: string }> }) {
  const [q, who, s] = await Promise.all([searchParams, session(), settings()]), soon = !s.accepting;
  return (<><Head who={soon ? who ?? undefined : who} /><main className="narrow split later"><div><h1>{soon ? "Be there when we open" : "Not today? Leave your name"}</h1>{soon && <p>We are getting the first sites ready. Leave your name and we write to you on the day you can build yours.</p>}<p>No account and no payment. {soon ? "" : "Someone at Proveo writes or calls once, around the time you pick. "}We don’t pass your details on. We delete them after a year.</p>{!soon && <p>Ready after all? <Link href="/register">Start building now</Link>.</p>}</div><InterestForm trade={TRADES_OK(q.trade) ?? "salon"} name={String(q.name || "").slice(0, 60)} soon={soon} /></main><Foot /></>);
}
