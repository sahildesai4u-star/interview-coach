import Link from "next/link";

/** Page title block used at the top of every app screen. */
export function PageHeader({ eyebrow, title, sub, actions }: { eyebrow?: string; title: string; sub?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="text-[0.95rem] font-semibold text-muted">{eyebrow}</p>}
        <h1 className="mt-1 text-[2.1rem] sm:text-[2.6rem]">{title}</h1>
        {sub && <p className="mt-2 max-w-[62ch] text-muted">{sub}</p>}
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
/* Score figures on a light background: green, amber, red. All pass AA on white and paper. */
export function scoreColour(s: number) {
  return s >= 75 ? "text-brand" : s >= 55 ? "text-amber-700" : "text-red-700";
}

export function ScoreRing({ value, size = 120, label, dark = false }: { value: number | null; size?: number; label?: string; dark?: boolean }) {
  const r = 44;
  const c = 2 * Math.PI * r;
  const v = value ?? 0;
  const color = value === null ? "#b8c2d1" : v >= 75 ? (dark ? "#e8f55c" : "#0d7a52") : v >= 55 ? "#d99a00" : "#d1352b";
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke={dark ? "rgba(255,255,255,0.16)" : "#dfe5ee"} strokeWidth="9" />
        <circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" strokeDasharray={`${(v / 100) * c} ${c}`} className="ring-draw" />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p className={`font-bold leading-none ${dark ? "text-white" : "text-ink"}`} style={{ fontSize: size * 0.28, fontStretch: "118%" }}>{value ?? "–"}</p>
          {label && <p className={`mt-1 font-semibold ${size < 110 ? "text-[0.72rem]" : "text-xs"} ${dark ? "text-white/60" : "text-muted"}`}>{label}</p>}
        </div>
      </div>
    </div>
  );
}

/** Tiny trend line. */
export function Sparkline({ values, className = "h-10 w-32", stroke = "#0d7a52" }: { values: number[]; className?: string; stroke?: string }) {
  if (values.length < 2) return null;
  const lo = Math.min(...values), hi = Math.max(...values), span = Math.max(1, hi - lo);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 100},${38 - ((v - lo) / span) * 34}`).join(" ");
  return (
    <svg viewBox="0 0 100 42" preserveAspectRatio="none" className={className} aria-hidden="true">
      <polyline points={pts} fill="none" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

// Tones mark meaning (good, warning, problem), shown as a short rule above the number; the number stays ink.
const TONES = {
  indigo: "bg-ink",
  emerald: "bg-brand",
  violet: "bg-ink",
  amber: "bg-[#d99a00]",
  rose: "bg-pen",
  sky: "bg-ink",
};

export function StatTile({ label, value, hint, tone = "indigo", href }: { label: string; value: string; hint?: string; tone?: keyof typeof TONES; href?: string }) {
  const inner = (
    <>
      <span className={`block h-[3px] w-8 rounded-full ${TONES[tone]}`} aria-hidden="true" />
      <p className="mt-3 text-sm text-muted">{label}</p>
      <p className="mt-1 text-[2rem] font-bold leading-none" style={{ fontStretch: "118%" }}>{value}</p>
      {hint && <p className="mt-2 text-sm text-muted">{hint}</p>}
    </>
  );
  const cls = "block rounded-[14px] border border-line bg-surface p-5 transition-colors";
  return href ? <Link href={href} className={`${cls} hover:border-ink/40`}>{inner}</Link> : <div className={cls}>{inner}</div>;
}

/** Meter for usage against a limit. */
export function Meter({ label, used, included, note }: { label: string; used: number; included: number; note?: string }) {
  const pct = included ? Math.min(100, Math.round((used / included) * 100)) : 0;
  return (
    <div>
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="font-bold">{used}<span className="text-xs font-normal text-muted"> / {included}</span></span>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-raised">
        <div className={`h-full rounded-full ${pct >= 90 ? "bg-pen" : "bg-ink"}`} style={{ width: `${pct}%` }} />
      </div>
      {note && <p className="mt-1 text-xs text-amber-700">{note}</p>}
    </div>
  );
}

/** A small check mark for feature lists. */
export function Tick({ light = false, className = "" }: { light?: boolean; className?: string }) {
  return <svg viewBox="0 0 20 20" className={`mt-[0.3em] h-4 w-4 shrink-0 ${light ? "text-accent" : "text-brand"} ${className}`} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="m4 10.5 3.5 3.5L16 6" /></svg>;
}

const ICONS = {
  chat: <path d="M4 5h16v11H9l-5 4z" />,
  mic: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" /></>,
  video: <><rect x="3" y="6" width="13" height="12" rx="2" /><path d="m16 10.5 5-3v9l-5-3" /></>,
  doc: <><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4M9 12h6M9 16h6" /></>,
  pencil: <><path d="m4 20 1-4L16 5l3 3L8 19z" /><path d="m14 7 3 3" /></>,
  target: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3.5" /></>,
  book: <><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" /><path d="M4 19V5" /></>,
  ear: <><path d="M7 10a5 5 0 1 1 10 0c0 3-3 4-3 7a3 3 0 0 1-6 0" /><path d="M10 10a2 2 0 1 1 4 0" /></>,
  speak: <><path d="M4 5h16v11h-7l-5 4v-4H4z" /><path d="M8 9h8M8 12h5" /></>,
  shield: <><path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z" /><path d="m9 12 2 2 4-4" /></>,
  speaker: <><path d="M4 9h4l5-4v14l-5-4H4z" /><path d="M16.5 8.5a5 5 0 0 1 0 7" /></>,
} as const;
export type IconName = keyof typeof ICONS;

/** Line icons used instead of emoji. */
export function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[name]}</svg>;
}
