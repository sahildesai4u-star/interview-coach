/** Shows a price, with the original struck through when a discount applies. */
export function Price({ price, full, className = "" }: { price: number; full: number; className?: string }) {
  if (!full) return <span className={className}>Free</span>;
  return (
    <span className={className}>
      ₹{price}
      {price < full && <span className="ml-1.5 text-[max(0.6em,0.8rem)] font-medium text-muted line-through decoration-pen decoration-2">₹{full}</span>}
    </span>
  );
}

export function PromoBanner({ pct, ends }: { pct: number; ends: string }) {
  return (
    <p className="rounded-[10px] bg-accent px-5 py-3 text-center font-semibold text-ink">
      Launch offer: {pct}% off all paid interviews and packs, until {ends}
    </p>
  );
}
