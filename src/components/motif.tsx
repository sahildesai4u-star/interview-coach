import { useId } from "react";
import type { WorldId } from "@/lib/types";

// The narrow border of each design, like the edge of a saree. It separates parts of the page. a = main colour, b = second colour.
const M: Record<WorldId, [number, string, string]> = {
  rangoli: [40, "M20 2C26 7 26 15 20 22 14 15 14 7 20 2z", "M0 12a4 4 0 1 0 .1 0M40 12a4 4 0 1 0 .1 0"], mor: [36, "M18 2C28 5 29 15 18 23 7 15 8 5 18 2z", "M18 8a4.5 4.5 0 1 0 .1 0"],
  mela: [44, "M2 3h18L11 21z", "M24 3h18L33 21z"], warli: [36, "M0 22 9 4l9 18zM18 22 27 4l9 18z", "M13 4h10l-5 9z"], diya: [44, "M8 13h28c-2 7-8 9-14 9s-12-2-14-9z", "M22 11c-4-4-2-7 0-10 2 3 4 6 0 10z"], barsaat: [30, "M9 3c5 7 6 9 6 12a6 6 0 0 1-12 0c0-3 1-5 6-12z", "M25 9c2 4 3 5 3 7a3 3 0 0 1-6 0c0-2 1-3 3-7z"],
  neem: [40, "M2 12C10 2 24 2 32 12 24 20 10 20 2 12z", "M35 12a2.5 2.5 0 1 0 .1 0"], kites: [36, "M12 1 23 12 12 23 1 12z", "M30 6l5 6-5 6-5-6z"], lotus: [44, "M22 2c5 6 5 13 0 20-5-7-5-14 0-20zM8 9c7 1 11 6 13 13C13 21 8 16 8 9zM36 9c-7 1-11 6-13 13 8-1 13-6 13-13z", "M0 20h5M39 20h5"],
  mogra: [32, "M10 5a3.5 3.5 0 1 0 .1 0M10 12.5a3.5 3.5 0 1 0 .1 0M5.5 8.7a3.5 3.5 0 1 0 .1 0M14.5 8.7a3.5 3.5 0 1 0 .1 0", "M25 8c4 4 4 7 0 11-4-4-4-7 0-11z"], sealink: [48, "M24 2 46 20H2zM24 9 12 19h24z", "M0 21h48v2H0z"], jaali: [36, "M18 1l4 7 8-1-3 7 6 5-8 1-1 3H12l-1-3-8-1 6-5-3-7 8 1z", "M18 9l3 4-3 4-3-4z"],
};
export function Motif({ world, a = "var(--f1)", b = "var(--f2)" }: { world: WorldId; a?: string; b?: string }) {
  const id = `m${useId().replace(/[^a-zA-Z0-9]/g, "")}`, [w, p, q] = M[world];
  return (<svg className="motif" width="100%" height="24" aria-hidden="true" focusable="false"><defs><pattern id={id} width={w} height="24" patternUnits="userSpaceOnUse"><path d={p} fill={a} fillRule="evenodd" /><path d={q} fill={b} stroke={b} strokeWidth=".5" /></pattern></defs><rect className="run" x={-w} width="110%" height="24" fill={`url(#${id})`} /></svg>);
}
