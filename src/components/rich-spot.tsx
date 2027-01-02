import { memo } from "react";
import type { TradeId } from "@/lib/types";
import { SPOTS, type SpotId } from "@/rich/spots";
import { uniform } from "@/rich/uniform";

/** A small picture of the thing itself, on a tile of its own so that it reads on any ground. */
export const Spot = memo(function Spot({ id, size = 72, className = "" }: { id: SpotId; size?: number; className?: string }) {
  return <span className={`spot ${className}`} style={{ "--s": `${size}px` } as React.CSSProperties} aria-hidden="true"><svg viewBox="0 0 64 64" dangerouslySetInnerHTML={{ __html: SPOTS[id] }} /></span>;
});
/** What someone wears or uses at work, with their first letter on it, until there is a photo. The letter is plain text, never markup. */
export const Uniform = memo(function Uniform({ trade, i, letter }: { trade: TradeId; i: number; letter: string }) {
  const u = uniform(trade, i);
  return <svg className="uni" viewBox="0 0 300 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g dangerouslySetInnerHTML={{ __html: u.art }} /><text x={u.x} y={u.y} fontSize={u.size} textAnchor="middle" dominantBaseline="central" fill={`var(--${u.ink})`}>{letter}</text></svg>;
});
