import type { CertSnapshot } from "@/lib/certificates";
import { Logo } from "@/components/logo";
import { ScoreRing } from "@/components/ui";

const fmt = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export function CertificateCard({ snap, preview = false }: { snap: CertSnapshot; preview?: boolean }) {
  const Name = preview ? "h2" : "h1"; // on its own page the name is the page title
  return (
    <div className="relative overflow-hidden rounded-[14px] border border-line bg-white p-7 sm:p-9">
      {preview && <span className="absolute right-5 top-5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">Preview</span>}
      <div className="relative">
        <Logo />
        <p className="mt-6 text-xs font-bold text-emerald-700">Verified results</p>
        <Name className="mt-1 text-3xl font-bold">{snap.name}</Name>
        {snap.role && <p className="text-sm text-muted">Preparing for {snap.role}</p>}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="flex items-center gap-4 rounded-2xl border border-line p-4">
            <ScoreRing value={snap.english?.score ?? null} size={72} />
            <div>
              <p className="text-xs font-semibold text-muted">Spoken English</p>
              <p className="font-serif text-xl font-bold">{snap.english ? snap.english.band : "Not taken"}</p>
              {snap.english && <p className="text-xs text-muted">{fmt(snap.english.date)}</p>}
            </div>
          </div>
          <div className="flex items-center gap-4 rounded-2xl border border-line p-4">
            <ScoreRing value={snap.interview?.score ?? null} size={72} />
            <div>
              <p className="text-xs font-semibold text-muted">Best interview score</p>
              <p className="font-serif text-xl font-bold">{snap.interview ? `${snap.interview.score}/100` : "Not taken"}</p>
              {snap.interview && <p className="text-xs text-muted">{snap.interview.mode} interview · {fmt(snap.interview.date)}</p>}
            </div>
          </div>
        </div>
        <p className="mt-5 text-xs text-muted">{snap.interviews} practice interview{snap.interviews === 1 ? "" : "s"} completed · issued {fmt(snap.issued)}</p>
      </div>
    </div>
  );
}
