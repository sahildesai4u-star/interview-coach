import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { bySlug, publicView } from "@/lib/clinics";
import { dateText, say } from "@/lib/say";
import { showPhone } from "@/lib/rules";
import { PrintButton } from "./print";

export const dynamic = "force-static";
export const revalidate = 60;
export const generateStaticParams = () => [];
export const metadata: Metadata = { title: "Rate list", robots: { index: false } };

/** The rate list on paper, for the clinic's wall. */
export default async function RateSheet({ params }: { params: Promise<{ slug: string }> }) {
  const c = await bySlug((await params).slug), v = c && publicView(c);
  if (!v?.open || !v.site.rates.length) notFound();
  const s = v.site;
  return (<main className="sheet">
    <PrintButton />
    <h1>{s.name.en}</h1><h2><span lang="mr">{s.name.mr}</span>{s.name.hi !== s.name.mr && <> <span lang="hi">{s.name.hi}</span></>}</h2>
    <table><thead><tr><th>Rate list</th><th lang="mr">दरपत्रक</th><th lang="hi">दर सूची</th><th>₹</th></tr></thead>
      <tbody>{s.rates.map((r) => <tr key={r.id}><td>{r.name.en}</td><td lang="mr">{r.name.mr}</td><td lang="hi">{r.name.hi}</td><td>{r.price === null ? "–" : `${r.from ? "from " : ""}${r.price.toLocaleString("en-IN")}`}</td></tr>)}</tbody></table>
    <p>{say("bill", "en")} <span lang="mr">{say("bill", "mr")}</span> <span lang="hi">{say("bill", "hi")}</span></p>
    <p>{s.ratesOn && `Rates as on ${dateText(s.ratesOn, "en")}. `}{s.address.en}{s.phone && `. Phone ${showPhone(s.phone)}`}{s.clinicReg && `. Clinic registration ${s.clinicReg}`}</p>
  </main>);
}
