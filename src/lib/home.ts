import { addressOf } from "./config.ts";
import type { Clinic } from "./types.ts";
/** The address a business puts on its board: its own domain while that opens the site, else the one under ours, which always works. */
export const ownOf = (c: Pick<Clinic, "slug" | "domain">) => (c.domain?.onAt && !c.domain.badAt ? c.domain.name : addressOf(c.slug));
