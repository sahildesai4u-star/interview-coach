import { memo } from "react";
import type { TradeId } from "@/lib/types";
import type { SpotId } from "@/rich/spots";
import { SPOT_ART, UNIFORMS, useArt } from "./art";

/** A small picture of the thing itself, on a tile of its own so that it reads on any ground. */
export const Spot = memo(function Spot({ id, size = 72, className = "" }: { id: SpotId; size?: number; className?: string }) {
  const { html, hold } = useArt(SPOT_ART, `spot ${id}`, (x) => x.SPOTS[id]);
  return <span className={`spot ${className}`} style={{ "--s": `${size}px` } as React.CSSProperties} aria-hidden="true"><svg ref={hold} viewBox="0 0 64 64" suppressHydrationWarning dangerouslySetInnerHTML={html} /></span>;
});
/** What someone wears or uses at work, with their first letter on it, until there is a photo. Only letters are ever put in, so a name can never become markup. */
export const Uniform = memo(function Uniform({ trade, i, letter }: { trade: TradeId; i: number; letter: string }) {
  const { html, hold } = useArt(UNIFORMS, `uniform ${trade} ${i} ${letter}`, (x) => { const u = x.uniform(trade, i); return `<g>${u.art}</g><text x="${u.x}" y="${u.y}" font-size="${u.size}" text-anchor="middle" dominant-baseline="central" fill="var(--${u.ink})">${[...letter].filter((c) => /[\p{L}\p{M}]/u.test(c)).join("")}</text>`; });
  return <svg ref={hold} className="uni" viewBox="0 0 300 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true" suppressHydrationWarning dangerouslySetInnerHTML={html} />;
});
