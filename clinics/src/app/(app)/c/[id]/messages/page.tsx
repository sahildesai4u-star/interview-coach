import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { mine, talkOut } from "@/lib/clinics";
import { enquiries } from "@/lib/requests";
import { SUPPORT } from "@/lib/config";
import { Shell } from "../shell";
import { Talk } from "./talk";
export const metadata: Metadata = { title: "Messages" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, m = await mine(id);
  if (!m) redirect("/login");
  const open = m.c.live ? (await enquiries(m.c)).filter((x) => !x.done).length : 0;
  return <Shell c={m.c} who={m.who} at="messages" open={open}><main className="narrow"><h1>Messages with Proveo</h1><p>Ask for a change, or ask us anything about your site. Every message also goes by email from {SUPPORT}, so nothing gets lost. You can answer those emails too.</p>
    <Talk id={id} first={talkOut(m.c)} me={m.who.email === m.c.email ? "clinic" : "proveo"} /></main></Shell>;
}
