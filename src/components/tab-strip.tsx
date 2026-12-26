"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/** A row of tabs that slides sideways on a phone and always brings the open tab into view. */
export default function TabStrip({ label, className, children }: { label: string; className: string; children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const where = `${usePathname()}?${useSearchParams()}`;
  useEffect(() => {
    const strip = ref.current;
    const open = strip?.querySelector<HTMLElement>("[aria-current=page]");
    if (!strip || !open || strip.scrollWidth <= strip.clientWidth) return;
    const s = strip.getBoundingClientRect();
    const o = open.getBoundingClientRect();
    strip.scrollLeft += o.left - s.left - (s.width - o.width) / 2;
  }, [where]);
  return <nav ref={ref} aria-label={label} className={`no-scrollbar overflow-x-auto overflow-y-hidden ${className}`}>{children}</nav>;
}
