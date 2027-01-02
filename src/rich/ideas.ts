import type { Room } from "./kit.ts";
import type { IdeaId } from "../lib/types.ts";
import { FACTS, type IdeaFacts } from "./idea-facts.ts";
import { kites } from "./idea-kites.ts";
import { shutter } from "./idea-shutter.ts";
import { rep } from "./idea-rep.ts";
import { houses as house } from "./idea-house.ts";
import { trees as tree } from "./idea-tree.ts";
import { road } from "./idea-road.ts";
import { rain } from "./idea-rain.ts";
import { hairs as hair } from "./idea-hair.ts";
import { hands as hand } from "./idea-hand.ts";
import { mirror } from "./idea-mirror.ts";
import { pour } from "./idea-pour.ts";
/** One idea a page can be built on: its scene, its small pieces, and the thread that ties the sections together. */
export type Drawing = {
  id: IdeaId; /** For the AI, on when to pick it. */ line: string;
  scene: (R: Room) => string;
  /** Moves the parts that CSS can't. Called for each frame while the scene is on the screen. */
  live?: (el: Element, R: Room, t: number, wind: number) => void;
  /** A bead of 40 by 40 around 0,0. */
  mark: (i: number, cast: string) => string;
  /** The thread along x from 0, at most 18 high to either side. */
  wire: (len: number, cast: string) => string;
  wireTone?: string;
  /** Something that gets bigger as t goes from 0 to 1, in a box of 400 by 400 that stands on its lower edge. */
  grow: (t: number, cast: string) => string;
};
export type Idea = Drawing & IdeaFacts;
/** All of them at once: for the server and for the builder. Pages that a visitor opens go through components/art.ts instead. */
export const IDEAS = Object.fromEntries(Object.entries({ kites, rep, shutter, house, tree, road, rain, hair, hand, mirror, pour }).map(([k, x]) => [k, { ...x, ...FACTS[k as IdeaId] }])) as Record<IdeaId, Idea>;
