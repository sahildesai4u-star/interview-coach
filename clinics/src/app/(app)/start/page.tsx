import type { Metadata } from "next";
import { settings } from "@/lib/clinics";
import { session } from "@/lib/session";
import { googleMode } from "@/lib/google";
import { ROOT, SUPPORT } from "@/lib/config";
import { Foot, Head } from "../chrome";
import { Apply } from "./apply";
export const metadata: Metadata = { title: "Apply for your site" };
export default async function Start({ searchParams }: { searchParams: Promise<{ name?: string; kind?: string; back?: string }> }) {
  const [q, who, s] = await Promise.all([searchParams, session(), settings()]);
  return (<><Head who={who} /><main className="narrow">{s.accepting ? <Apply root={ROOT} name={String(q.name || "").slice(0, 60)} kind={String(q.kind || "").slice(0, 60)} email={who?.email || ""} google={googleMode() !== "off"} back={q.back === "1"} /> : <div className="closed"><h1>Applications open soon</h1><p>We are getting the first clinics ready. Write to <a href={`mailto:${SUPPORT}`}>{SUPPORT}</a> and we’ll tell you when it opens.</p></div>}</main><Foot /></>);
}
