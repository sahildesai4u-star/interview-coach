import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { mine } from "@/lib/clinics";
import { enquiries, waMode } from "@/lib/requests";
import { TEST } from "@/lib/config";
import { Shell } from "../shell";
import { Requests } from "./list";
import { WaSet } from "./wa-set";
export const metadata: Metadata = { title: "Requests" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, m = await mine(id);
  if (!m) redirect("/login");
  // Patients' names and numbers are for the clinic alone, not for Proveo.
  const theirs = m.c.email === m.who.email, list = await enquiries(m.c);
  return <Shell c={m.c} who={m.who} at="requests" open={list.filter((x) => !x.done).length}><main className="narrow split reqs">
    <div><h1>People who asked for a time</h1>
      {theirs ? <Requests id={id} first={list} live={Boolean(m.c.live)} ask={Boolean(m.c.live?.ask)} /> : <p>There {list.length === 1 ? "is 1 request" : `are ${list.length} requests`}. Only the clinic can see patients’ names and numbers.</p>}</div>
    {theirs && <WaSet id={id} wa={m.c.wa} mode={waMode()} test={TEST} email={m.c.email} phone={m.c.draft.whatsapp || m.c.draft.phone} />}
  </main></Shell>;
}
