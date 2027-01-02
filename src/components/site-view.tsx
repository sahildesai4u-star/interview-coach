"use client";
import dynamic from "next/dynamic";
import type { Props } from "./plain-view";
import { RichView } from "./rich-view";

// Only a site with the older design needs the code of that design.
const PlainView = dynamic(() => import("./plain-view").then((m) => m.PlainView));
export const Resting = dynamic(() => import("./resting").then((m) => m.Resting));
/** Sites made since the drawn pages came have one; the rest keep the design they were approved with. */
export const SiteView = (p: Props) => (p.site.rich ? <RichView {...p} /> : <PlainView {...p} />);
