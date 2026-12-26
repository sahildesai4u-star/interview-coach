import type { CSSProperties } from "react";
// Small tools shared by all the drawings.
export const rnd = (seed: number) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; };
export const f = (n: number) => +n.toFixed(1);
export const sway = (deg: number, sec: number, delay: number, origin: string): CSSProperties => ({ "--sw": `${deg}deg`, animationDuration: `${sec}s`, animationDelay: `${delay}s`, transformOrigin: origin }) as CSSProperties;

export function Sky({ id, h = 700, x = 930, y = 300, r = 120 }: { id: string; h?: number; x?: number; y?: number; r?: number }) {
  return (<>
    <defs><linearGradient id={`${id}k`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--sky1)" /><stop offset=".55" stopColor="var(--sky2)" /><stop offset="1" stopColor="var(--sky3)" /></linearGradient></defs>
    <rect x="-20" width="1240" height={h} fill={`url(#${id}k)`} />
    <circle cx={x} cy={y} r={r * 1.32} fill="var(--orb)" opacity=".28" /><circle cx={x} cy={y} r={r} fill="var(--orb)" />
  </>);
}
