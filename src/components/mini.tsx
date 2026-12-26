import type { WorldId } from "@/lib/types";
import { vars } from "@/lib/worlds";
import { Scene } from "./scenes";
/** A small likeness of a site's page, for the shopfront. It moves only while `alive`, or while someone points at it. */
export const Mini = ({ world, line, tone = 0, alive, first = "Ask for a time" }: { world: WorldId; line: string; tone?: 0 | 1; alive?: boolean; first?: string }) => (
  <div className={`mini ${alive ? "alive" : ""}`} style={vars(world, tone)} aria-hidden="true"><Scene world={world} /><div><b>{line}</b><p><span>{first}</span><span>Call</span></p></div></div>);
