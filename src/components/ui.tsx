import Link from "next/link";

/** Page title block used at the top of every app screen. */
export function PageHeader({ eyebrow, title, sub, actions }: { eyebrow?: string; title: string; sub?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">{eyebrow}</p>}
        <h1 className="mt-1 font-serif text-3xl font-extrabold sm:text-[2.1rem]">{title}</h1>
        {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function SectionTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <div>
      <h2 className="font-serif text-xl font-bold">{title}</h2>
      {sub && <p className="text-sm text-muted">{sub}</p>}
    </div>
  );
}

/** Circular score out of 100. */
export function ScoreRing({ value, size = 120, label, dark = false }: { value: number | null; size?: number; label?: string; dark?: boolean }) {
  const r = 44;
  const c = 2 * Math.PI * r;
  const v = value ?? 0;
  const color = value === null ? "#a5b4fc" : v >= 75 ? "#34d399" : v >= 55 ? "#fbbf24" : "#f87171";
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke={dark ? "rgba(255,255,255,0.14)" : "#e2e6f3"} strokeWidth="9" />
        <circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" strokeDasharray={`${(v / 100) * c} ${c}`} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p className={`font-serif font-extrabold leading-none ${dark ? "text-white" : "text-ink"}`} style={{ fontSize: size * 0.28 }}>{value ?? "–"}</p>
          {label && <p className={`mt-1 text-[10px] font-semibold uppercase tracking-wider ${dark ? "text-white/60" : "text-muted"}`}>{label}</p>}
        </div>
      </div>
    </div>
  );
}

/** Tiny trend line. */
export function Sparkline({ values, className = "h-10 w-32", stroke = "#34d399" }: { values: number[]; className?: string; stroke?: string }) {
  if (values.length < 2) return null;
  const lo = Math.min(...values), hi = Math.max(...values), span = Math.max(1, hi - lo);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 100},${38 - ((v - lo) / span) * 34}`).join(" ");
  return (
    <svg viewBox="0 0 100 42" preserveAspectRatio="none" className={className} aria-hidden="true">
      <polyline points={pts} fill="none" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

const TONES = {
  indigo: "from-indigo-50 to-white text-indigo-600",
  emerald: "from-emerald-50 to-white text-emerald-600",
  violet: "from-violet-50 to-white text-violet-600",
  amber: "from-amber-50 to-white text-amber-600",
  rose: "from-rose-50 to-white text-rose-600",
  sky: "from-sky-50 to-white text-sky-600",
};

export function StatTile({ label, value, hint, tone = "indigo", href }: { label: string; value: string; hint?: string; tone?: keyof typeof TONES; href?: string }) {
  const inner = (
    <>
      <p className="text-xs font-semibold text-muted">{label}</p>
      <p className={`mt-2 font-serif text-3xl font-extrabold ${TONES[tone].split(" ").pop()}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </>
  );
  const cls = `block rounded-3xl border border-line bg-linear-to-br ${TONES[tone].split(" ").slice(0, 2).join(" ")} p-5 shadow-sm transition`;
  return href ? <Link href={href} className={`${cls} hover:-translate-y-0.5 hover:shadow-md`}>{inner}</Link> : <div className={cls}>{inner}</div>;
}

/** Meter for usage against a limit. */
export function Meter({ label, used, included, note }: { label: string; used: number; included: number; note?: string }) {
  const pct = included ? Math.min(100, Math.round((used / included) * 100)) : 0;
  return (
    <div>
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="font-serif font-bold">{used}<span className="font-sans text-xs font-normal text-muted"> / {included}</span></span>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-raised">
        <div className={`h-full rounded-full ${pct >= 90 ? "bg-red-500" : "bg-linear-to-r from-brand to-[#7c3aed]"}`} style={{ width: `${pct}%` }} />
      </div>
      {note && <p className="mt-1 text-xs text-amber-700">{note}</p>}
    </div>
  );
}
