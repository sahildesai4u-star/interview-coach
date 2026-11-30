/** Shows a price, with the original struck through when a discount applies. */
export function Price({ price, full, className = "" }: { price: number; full: number; className?: string }) {
  if (!full) return <span className={className}>Free</span>;
  return (
    <span className={className}>
      ₹{price}
      {price < full && <span className="ml-1.5 text-[0.6em] font-medium text-muted line-through">₹{full}</span>}
    </span>
  );
}

export function PromoBanner({ pct, ends }: { pct: number; ends: string }) {
  return (
    <div className="rounded-2xl bg-linear-to-r from-brand-dark via-[#6d5efc] to-[#7c3aed] shadow-md shadow-indigo-600/20 px-5 py-3 text-center text-sm font-semibold text-white">
      🎉 Launch offer: {pct}% off all paid interviews and packs — until {ends}
    </div>
  );
}
