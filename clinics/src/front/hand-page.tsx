import type { Metadata } from "next";
import type { HandPage } from "./hand";
import { Ld, Raw } from "./raw";
import { handLd } from "./seo";
import { Shell } from "./shell";
/** A page about work done by hand. Nothing on it depends on who looks, so it is made once, when the site is built. */
export const handMeta = (p: HandPage): Metadata => ({ title: p.title.length > 44 ? { absolute: p.title } : p.title, description: p.desc, alternates: { canonical: p.path }, openGraph: { title: p.title, description: p.desc, url: p.path, images: ["/front/img/og.png"] } });
export const HandView = ({ p }: { p: HandPage }) => <Shell at={p.path} staged={p.staged} stick="enquire"><Raw html={p.body} /><Ld graph={handLd(p)} /></Shell>;
