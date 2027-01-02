"use client";
import { useEffect, useMemo, useState } from "react";
import { useDrawn } from "@/components/art";
import { TRADE } from "@/lib/trades";
import type { TradeId } from "@/lib/types";
import { richForKind } from "@/lib/rich";
import { SiteCard } from "./card";
const ROUND: { trade: TradeId; k: number; name: string }[] = [{ trade: "food", k: 0, name: "Kadak Chai Room" }, { trade: "shop", k: 0, name: "Resham Gully" }, { trade: "home", k: 0, name: "Theek Karo Repairs" }];
/** Beside the sign-in: a few sites, one after the other. */
export function DoorCard() {
  const [next, setI] = useState(0), i = useDrawn(next, (n) => [richForKind(ROUND[n].trade, ROUND[n].k).idea]), x = ROUND[i], kind = TRADE[x.trade].kinds[x.k], rich = useMemo(() => richForKind(x.trade, x.k), [x]);
  useEffect(() => { if (matchMedia("(prefers-reduced-motion:reduce)").matches) return; const t = setInterval(() => { if (!document.hidden) setI((n) => (n + 1) % ROUND.length); }, 6000); return () => clearInterval(t); }, []);
  return <div className="holo-wrap fade" aria-hidden="true"><div className="float"><div className="holo" data-holo><SiteCard s={{ trade: x.trade, rich, line: { en: kind.line, mr: kind.line, hi: kind.line }, rows: [] }} rows={0} id="door" name={x.name} kind={kind.short} lang="en" plate={`${x.name.toLowerCase().replace(/ /g, "-")}.proveo.in`} note="Sample site" moving /></div></div></div>;
}
