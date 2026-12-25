import type { WorldId } from "@/lib/types";
import { vars } from "@/lib/worlds";
import { Scene } from "./scenes";
/** A small likeness of a clinic's page, for the shopfront. */
export const Mini = ({ world, line, tone = 0 }: { world: WorldId; line: string; tone?: 0 | 1 }) => (
  <div className="mini" style={vars(world, tone)} aria-hidden="true"><Scene world={world} /><div><b>{line}</b><p><span>Ask for a time</span><span>Call</span></p></div></div>);
