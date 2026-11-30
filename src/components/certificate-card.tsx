import type { CertSnapshot } from "@/lib/certificates";
import { Logo } from "@/components/logo";
import { ScoreRing } from "@/components/ui";

const fmt = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export function CertificateCard({ snap, preview = false }: { snap: CertSnapshot; preview?: boolean }) {
  return (
    <div className="relative overflow-hidden rounded-[28px] border border-line bg-white p-7 shadow-[0_30px_70px_-35px_rgba(49,46,129,0.35)] sm:p-9">
      <div className="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full bg-emerald-200/40 blur-3xl" />
      {preview && <span className="absolute right-5 top-5 rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold text-amber-900">Preview</span>}
      <div className="relative">
        <Logo />
        <p className="mt-6 text-xs font-bold uppercase tracking-[0.16em] text-emerald-600">Verified results</p>
        <h3 className="mt-1 font-serif text-3xl font-extrabold">{snap.name}</h3>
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
