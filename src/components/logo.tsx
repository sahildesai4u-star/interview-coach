// Proveo logo: a "P" whose bowl is closed by a proof check mark. Pure SVG, scales anywhere.
export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#4f46e5" />
      <path d="M0 16A16 16 0 0 1 16 0h32a16 16 0 0 1 16 16v4C44 30 20 34 0 30z" fill="#7c6dff" opacity="0.55" />
      <path d="M22 50V15h12.5C42.5 15 48 20.2 48 27.3S42.5 39.5 34.5 39.5H22" fill="none" stroke="#fff" strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M29.6 27.4l3.4 3.4 6.2-6.8" fill="none" stroke="#34d399" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ className = "", mark = "h-8 w-8", text = "text-[1.35rem]" }: { className?: string; mark?: string; text?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark className={mark} />
      <span className={`font-serif font-extrabold tracking-[-0.03em] text-ink ${text}`}>
        Prove<span className="text-brand">o</span>
      </span>
    </span>
  );
}
