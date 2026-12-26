import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { clock, mine } from "@/lib/clinics";
import { TEST } from "@/lib/config";
import { enquiries, practiceLog } from "@/lib/requests";
import { showPhone } from "@/lib/rules";
import { siteUrl } from "../../../c/[id]/shell";
import { Phones } from "./phones";
export const metadata: Metadata = { title: "Practice WhatsApp", robots: { index: false } };
/** Two phones side by side. Nothing here reaches WhatsApp, yet each press runs the same code as a real reply. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, m = TEST ? await mine(id) : null;
  if (!TEST) notFound();
  if (!m) redirect("/login");
  const [list, log] = await Promise.all([enquiries(m.c), practiceLog(id)]), c = m.c;
  return (<main className="narrow wide pwa"><p className="ribbon">Practice phones. No message leaves this page</p>
    <p style={{ marginBottom: 8 }}><Link href={`/c/${id}/requests`}>Back to requests</Link></p><h1>A request, from the patient to the clinic and back</h1>
    <p className="lead">Send a request, then press the buttons on both phones. You can also type on either one. On the real site these are ordinary WhatsApp messages from Proveo’s number.</p>
    <Phones id={id} clinic={c.draft.name.en || c.apply.clinic} number={showPhone(c.wa.number)} ready={c.wa.on && Boolean(c.wa.yesAt)} open={Boolean(c.live)} site={siteUrl(c.slug)} log={log} people={list.map((x) => ({ id: x.id, name: x.name, phone: showPhone(x.phone) }))} now={clock(c)} /></main>);
}
