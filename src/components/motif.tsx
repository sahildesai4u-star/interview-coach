import { useId } from "react";
import type { WorldId } from "@/lib/types";

// The narrow border of each design, like the edge of a saree. It separates parts of the page. a = main colour, b = second colour.
const M: Record<WorldId, [number, string, string]> = {
  rangoli: [40, "M20 2C26 7 26 15 20 22 14 15 14 7 20 2z", "M0 12a4 4 0 1 0 .1 0M40 12a4 4 0 1 0 .1 0"], mor: [36, "M18 2C28 5 29 15 18 23 7 15 8 5 18 2z", "M18 8a4.5 4.5 0 1 0 .1 0"],
  mela: [44, "M2 3h18L11 21z", "M24 3h18L33 21z"], warli: [36, "M0 22 9 4l9 18zM18 22 27 4l9 18z", "M13 4h10l-5 9z"], diya: [44, "M8 13h28c-2 7-8 9-14 9s-12-2-14-9z", "M22 11c-4-4-2-7 0-10 2 3 4 6 0 10z"], barsaat: [30, "M9 3c5 7 6 9 6 12a6 6 0 0 1-12 0c0-3 1-5 6-12z", "M25 9c2 4 3 5 3 7a3 3 0 0 1-6 0c0-2 1-3 3-7z"],
  neem: [40, "M2 12C10 2 24 2 32 12 24 20 10 20 2 12z", "M35 12a2.5 2.5 0 1 0 .1 0"], kites: [36, "M12 1 23 12 12 23 1 12z", "M30 6l5 6-5 6-5-6z"], lotus: [44, "M22 2c5 6 5 13 0 20-5-7-5-14 0-20zM8 9c7 1 11 6 13 13C13 21 8 16 8 9zM36 9c-7 1-11 6-13 13 8-1 13-6 13-13z", "M0 20h5M39 20h5"],
  mogra: [32, "M10 5a3.5 3.5 0 1 0 .1 0M10 12.5a3.5 3.5 0 1 0 .1 0M5.5 8.7a3.5 3.5 0 1 0 .1 0M14.5 8.7a3.5 3.5 0 1 0 .1 0", "M25 8c4 4 4 7 0 11-4-4-4-7 0-11z"], sealink: [48, "M24 2 46 20H2zM24 9 12 19h24z", "M0 21h48v2H0z"], jaali: [36, "M18 1l4 7 8-1-3 7 6 5-8 1-1 3H12l-1-3-8-1 6-5-3-7 8 1z", "M18 9l3 4-3 4-3-4z"],
  aaina: [34, "M17 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zm0 3a6 6 0 1 0 0 12 6 6 0 0 0 0-12z", "M34 9a3 3 0 1 0 .1 0M0 9a3 3 0 1 0 .1 0"], mehendi: [38, "M19 2c7 4 9 12 3 19-1-4-5-4-6 0-6-7-4-15 3-19z", "M4 10a3 3 0 1 0 .1 0M34 10a3 3 0 1 0 .1 0M19 8a2.5 2.5 0 1 0 .1 0"],
  phala: [40, "M2 18h12v3H2zM20 4l7 14H13zm0 5-4 7h8z", "M32 6h2v5h5v2h-5v5h-2v-5h-5v-2h5z"], library: [42, "M4 4h7v17H4zM13 2h6v19h-6zM21 6h8v15h-8z", "M31 5l6-1 3 16-6 1z"],
  chai: [40, "M8 6h16l-2 15H10z", "M12 1c2 2-2 2 0 4M20 1c2 2-2 2 0 4M30 12a4 4 0 1 0 .1 0"], bakery: [38, "M4 12h20l-3 9H7zM14 3c5 0 9 3 10 7H4c1-4 5-7 10-7z", "M32 9a3 3 0 1 0 .1 0M31 16h2v5h-2z"],
  surya: [44, "M10 18a12 12 0 0 1 24 0z", "M21 1h2v4h-2zM8 6l2-1 2 4-2 1zM34 5l2 1-2 4-2-1zM2 20h40v1.6H2z"], akhada: [48, "M10 5h5v14h-5zM33 5h5v14h-5zM5 8h4v8H5zM39 8h4v8h-4z", "M15 11h18v2.4H15z"],
  bazaar: [36, "M0 2h9v11a4.5 4.5 0 0 1-9 0zM18 2h9v11a4.5 4.5 0 0 1-9 0z", "M9 2h9v11a4.5 4.5 0 0 1-9 0zM27 2h9v11a4.5 4.5 0 0 1-9 0z"], saree: [40, "M20 2c9 5 10 12 4 19-2-1-1-4 1-6-4-1-6-1-9 1 1 2 1 4 0 5-6-7-5-14 4-19z", "M2 3h2v18H2zM36 3h2v18h-2z"],
  gali: [44, "M4 12 13 4l9 8v9H4z", "M26 14l6-5 7 5v7H26zM11 14h4v7h-4z"], toolbox: [44, "M12 2a6 6 0 0 0-5 9l-1 10h6l-1-9a6 6 0 0 0 3-9l-1 5-3 0z", "M30 3l7 4v8l-7 4-7-4V7zm0 5a3 3 0 1 0 .1 0"],
};
export function Motif({ world, a = "var(--f1)", b = "var(--f2)" }: { world: WorldId; a?: string; b?: string }) {
  const id = `m${useId().replace(/[^a-zA-Z0-9]/g, "")}`, [w, p, q] = M[world];
  return (<svg className="motif" width="100%" height="24" aria-hidden="true" focusable="false"><defs><pattern id={id} width={w} height="24" patternUnits="userSpaceOnUse"><path d={p} fill={a} fillRule="evenodd" /><path d={q} fill={b} stroke={b} strokeWidth=".5" /></pattern></defs><rect className="run" x={-w} width="110%" height="24" fill={`url(#${id})`} /></svg>);
}
