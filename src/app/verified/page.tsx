import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildSnapshot } from "@/lib/certificates";
import { getPrices } from "@/lib/pricing";
import PayButton from "@/components/pay-button";
import { PageHeader, Tick } from "@/components/ui";
import { CertificateCard } from "@/components/certificate-card";
import CopyLink from "./copy-link";

export const metadata: Metadata = { title: "Proveo Verified" };
export const dynamic = "force-dynamic";

export default async function VerifiedPage() {
  const [{ user }, { verified }] = await Promise.all([getUser(), getPrices()]);
  if (!user) redirect("/login?next=/verified");
  const admin = createAdminClient();
  const origin = (process.env.NEXT_PUBLIC_SITE_URL || "https://proveo.in").replace(/\/$/, "");

  const { data: certs } = await admin.from("certificates").select("id, token, paid, snapshot, created_at").eq("user_id", user.id).eq("revoked", false).order("created_at", { ascending: false });
  const issued = (certs || []).filter((c) => c.paid);
  const snap = await buildSnapshot(user.id);

  // Keep one unpaid draft per person, refreshed with their latest results each visit.
  let draft = (certs || []).find((c) => !c.paid);
  if (snap) {
    if (draft) await admin.from("certificates").update({ snapshot: snap }).eq("id", draft.id);
    else draft = (await admin.from("certificates").insert({ user_id: user.id, snapshot: snap }).select("id, token, paid, snapshot, created_at").single()).data || undefined;
  }

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Proveo Verified" title="Show employers what you've proved" sub="A shareable certificate of your spoken English band and best interview score, for your CV, LinkedIn or job applications." />

      {issued.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-serif text-xl font-bold">Your certificates</h2>
          {issued.map((c) => (
            <div key={c.id} className="card flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold">Issued {new Date(c.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</p>
                <p className="text-xs text-muted">{origin}/v/{c.token}</p>
              </div>
              <div className="flex gap-2">
                <CopyLink url={`${origin}/v/${c.token}`} />
                <Link href={`/v/${c.token}`} className="btn-ghost !py-2">Open</Link>
              </div>
            </div>
          ))}
        </section>
      )}

      {!snap ? (
        <div className="card text-center">
          <p className="hand -rotate-1 text-xl text-brand">nothing here yet</p>
          <p className="mt-1 font-semibold">Nothing to certify yet</p>
          <p className="text-sm text-muted">Take the spoken English test or a practice interview first. Your best results go on the certificate.</p>
          <div className="mt-4 flex justify-center gap-2">
            <Link href="/tests" className="btn-primary">Take the English test</Link>
            <Link href="/dashboard#practice" className="btn-ghost">Practise an interview</Link>
          </div>
        </div>
      ) : (
        <section className="grid items-start gap-6 lg:grid-cols-[1.2fr_1fr]">
          <CertificateCard snap={snap} preview />
          <div className="card space-y-4">
            <h2 className="font-serif text-xl font-bold">{issued.length ? "Issue an updated certificate" : "Get your certificate"}</h2>
            <ul className="space-y-2 text-sm">
              <li className="flex gap-2"><Tick />A permanent link you can paste on your CV and LinkedIn</li>
              <li className="flex gap-2"><Tick />Shows your best English band and interview score, with dates</li>
              <li className="flex gap-2"><Tick />Anyone can open it to check it&apos;s real</li>
              <li className="flex gap-2"><Tick />Practise more and issue a new one whenever your scores improve</li>
            </ul>
            {draft && <PayButton body={{ certificateId: draft.id }} label={`Get verified · ₹${verified}`} className="btn-primary w-full !py-3" />}
            <p className="text-xs text-muted">Scores come from tests taken on Proveo. Proveo does not check identity documents.</p>
          </div>
        </section>
      )}
    </div>
  );
}
