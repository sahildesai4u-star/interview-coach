const P: Record<string, string> = {
  open: "M9 5H5v14h14v-4M13 5h6v6M19 5l-9 9", home: "M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z", talk: "M4 5h16v11H9l-5 4z", people: "M15.5 19v-1.5a4 4 0 0 0-4-4h-4a4 4 0 0 0-4 4V19M9.5 10.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM20.5 19v-1.5a4 4 0 0 0-3-3.8M15.5 4.7a3 3 0 0 1 0 5.6",
  rupee: "M7 5h10M7 9.5h10M7 5h3.5a4.5 4.5 0 0 1 0 9H7l7 6", more: "M5 7h14M5 12h14M5 17h14", tick: "M4.5 12.5l5 5L20 7", shop: "M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9c0 3 4 3 4 0 0 3 4 3 4 0 0 3 4 3 4 0 0 3 4 3 4 0M10 20v-6h4v6",
  bell: "M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15zM10 21h4", find: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20.5 20.5 16 16", back: "M15 5l-7 7 7 7", out: "M14 5h5v14h-5M4 12h10M10 8l4 4-4 4", down: "M12 4v11M7 11l5 5 5-5M5 20h14", close: "M6 6l12 12M18 6 6 18", image: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9.5h.01", clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.5 2", warn: "M12 4 2.8 19.5h18.4zM12 10v4.5M12 17.2h.01",
};
export function Ic({ n, size = 22 }: { n: keyof typeof P | string; size?: number }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n] || P.more} /></svg>;
}
