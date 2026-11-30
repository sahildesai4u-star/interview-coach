// Small product illustrations for menus and tiles. Pure SVG, drawn in the app's warm palette.

type Props = { className?: string };
const base = "h-full w-full";

function Frame({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <svg viewBox="0 0 120 80" className={className || base} aria-hidden="true">
      <defs>
        <radialGradient id="glow" cx="70%" cy="20%" r="80%">
          <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#7c3aed" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="120" height="80" rx="12" fill="#eef0ff" />
      <rect width="120" height="80" rx="12" fill="url(#glow)" />
      {children}
    </svg>
  );
}

export function ChatArt({ className }: Props) {
  return (
    <Frame className={className}>
      <rect x="18" y="16" width="56" height="18" rx="9" fill="#ffffff" />
      <rect x="26" y="23" width="36" height="4" rx="2" fill="#aab1d6" />
      <rect x="46" y="42" width="56" height="20" rx="10" fill="#4f46e5" />
      <rect x="54" y="50" width="38" height="4" rx="2" fill="#ffffff" />
    </Frame>
  );
}

export function MicArt({ className }: Props) {
  return (
    <Frame className={className}>
      <rect x="52" y="14" width="16" height="30" rx="8" fill="#4f46e5" />
      <path d="M44 38a16 16 0 0 0 32 0" stroke="#ffffff" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M60 54v10" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
      {[14, 22, 30, 88, 96, 104].map((x, i) => (
        <rect key={x} x={x} y={40 - [6, 12, 8, 10, 14, 6][i]} width="4" height={[6, 12, 8, 10, 14, 6][i] * 2} rx="2" fill="#aab1d6" opacity="0.7" />
      ))}
    </Frame>
  );
}

export function CameraArt({ className }: Props) {
  return (
    <Frame className={className}>
      <rect x="22" y="18" width="62" height="44" rx="10" fill="#ffffff" />
      <circle cx="53" cy="36" r="9" fill="#aab1d6" />
      <path d="M38 60c2-10 28-10 30 0" fill="#aab1d6" />
      <path d="M84 32l16-9v34l-16-9z" fill="#4f46e5" />
      <circle cx="32" cy="27" r="3" fill="#ef4444" />
    </Frame>
  );
}

export function CvArt({ className }: Props) {
  return (
    <Frame className={className}>
      <rect x="34" y="10" width="44" height="60" rx="6" fill="#ffffff" />
      <rect x="41" y="18" width="20" height="4" rx="2" fill="#23285c" />
      {[28, 34, 40, 46, 52].map((y) => (
        <rect key={y} x="41" y={y} width={y % 12 === 4 ? 24 : 30} height="3" rx="1.5" fill="#aab1d6" />
      ))}
      <circle cx="82" cy="54" r="13" fill="#4f46e5" />
      <text x="82" y="58" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">92</text>
    </Frame>
  );
}

export function ScreenArt({ className }: Props) {
  return (
    <Frame className={className}>
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${18 + i * 10} ${14 + i * 8})`}>
          <rect width="40" height="50" rx="5" fill={i === 2 ? "#ffffff" : "#ffffff"} />
          {i === 2 && [10, 17, 24, 31].map((y) => <rect key={y} x="7" y={y} width="26" height="3" rx="1.5" fill="#aab1d6" />)}
        </g>
      ))}
      <rect x="80" y="22" width="26" height="8" rx="4" fill="#10b981" />
      <rect x="80" y="36" width="20" height="8" rx="4" fill="#f59e0b" />
      <rect x="80" y="50" width="14" height="8" rx="4" fill="#aab1d6" />
    </Frame>
  );
}

export function BoardArt({ className }: Props) {
  return (
    <Frame className={className}>
      {[0, 1, 2, 3].map((c) => (
        <g key={c} transform={`translate(${12 + c * 25} 14)`}>
          <rect width="22" height="54" rx="5" fill="#23285c" />
          {Array.from({ length: 3 - (c % 3) }).map((_, r) => (
            <rect key={r} x="3" y={5 + r * 15} width="16" height="12" rx="3" fill={c === 2 && r === 0 ? "#4f46e5" : "#ffffff"} />
          ))}
        </g>
      ))}
    </Frame>
  );
}

export function ReportArt({ className }: Props) {
  return (
    <Frame className={className}>
      <rect x="20" y="14" width="80" height="52" rx="8" fill="#ffffff" />
      {[["#10b981", 50], ["#4f46e5", 38], ["#f59e0b", 30], ["#aab1d6", 22]].map(([c, w], i) => (
        <g key={i}>
          <rect x="30" y={24 + i * 10} width="56" height="5" rx="2.5" fill="#23285c" />
          <rect x="30" y={24 + i * 10} width={w as number} height="5" rx="2.5" fill={c as string} />
        </g>
      ))}
    </Frame>
  );
}

export function ShieldArt({ className }: Props) {
  return (
    <Frame className={className}>
      <path d="M60 12l24 9v18c0 15-10 25-24 30-14-5-24-15-24-30V21z" fill="#ffffff" />
      <path d="M50 40l7 7 14-15" stroke="#10b981" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Frame>
  );
}
