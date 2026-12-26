// Proveo logo: lowercase wordmark whose last "o" is a score ring, going up. Pure SVG + text, scales anywhere.

/** App icon: the score ring on a navy tile. */
export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#0f1330" />
      <circle cx="32" cy="32" r="16" fill="none" stroke="#2a2f5a" strokeWidth="7.5" />
      <circle cx="32" cy="32" r="16" fill="none" stroke="#34d399" strokeWidth="7.5" strokeLinecap="round" strokeDasharray="75 101" transform="rotate(-90 32 32)" />
    </svg>
  );
}

/** The ring that replaces the final "o" in the wordmark. Sized in em so it matches the text. */
function RingO({ dark }: { dark?: boolean }) {
  return (
    <svg viewBox="0 0 40 40" className="ml-[0.04em] inline-block h-[0.56em] w-[0.56em] align-baseline" aria-hidden="true">
      <circle cx="20" cy="20" r="14.5" fill="none" stroke={dark ? "rgba(255,255,255,0.22)" : "#dfe3f3"} strokeWidth="7" />
      <circle cx="20" cy="20" r="14.5" fill="none" stroke="#10b981" strokeWidth="7" strokeLinecap="round" strokeDasharray="68 91" transform="rotate(-90 20 20)" />
    </svg>
  );
}

export function Logo({ className = "", text = "text-[1.45rem]", dark = false }: { className?: string; mark?: string; text?: string; dark?: boolean }) {
  return (
    <span className={`inline-flex items-baseline font-serif font-extrabold leading-none tracking-[-0.045em] ${dark ? "text-white" : "text-ink"} ${text} ${className}`} aria-label="Proveo">
      prove<RingO dark={dark} />
    </span>
  );
}
