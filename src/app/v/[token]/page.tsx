import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import type { CertSnapshot } from "@/lib/certificates";
import { CertificateCard } from "@/components/certificate-card";

export const dynamic = "force-dynamic";

async function load(token: string) {
  if (!/^[a-f0-9]{32}$/.test(token)) return null;
  const { data } = await createAdminClient().from("certificates").select("snapshot, paid, revoked").eq("token", token).maybeSingle();
  if (!data || !data.paid || data.revoked) return null;
  return data.snapshot as CertSnapshot;
}

export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
  const snap = await load((await params).token);
  return { title: snap ? `${snap.name} · Proveo Verified` : "Certificate not found", robots: { index: false, follow: false } };
}

export default async function PublicCertificate({ params }: { params: Promise<{ token: string }> }) {
  const snap = await load((await params).token);
  if (!snap) notFound();
  return (
    <div className="mx-auto max-w-2xl space-y-6 pt-4">
      <CertificateCard snap={snap} />
      <div className="rounded-2xl border border-line bg-white/70 p-5 text-sm text-muted">
        <p><b className="text-ink">About this certificate.</b> These scores come from a spoken English test and AI mock interviews the candidate took on Proveo. Proveo checks how results were produced, not identity documents.</p>
        <p className="mt-3"><Link href="/?for=employers" className="font-semibold text-brand">Hiring? Test your own candidates with Proveo →</Link></p>
      </div>
    </div>
  );
}
