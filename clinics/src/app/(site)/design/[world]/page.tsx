import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SAMPLES } from "@/lib/samples";
import { WORLD } from "@/lib/worlds";
import { WORLDS, type Site, type WorldId } from "@/lib/types";
import { Design } from "./design";

export const revalidate = 300;
export const dynamicParams = false;
export const generateStaticParams = () => WORLDS.map((world) => ({ world }));
type P = { params: Promise<{ world: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { return { title: `${WORLD[(await params).world as WorldId]?.name ?? "Design"}, a sample`, robots: { index: false } }; }

/** One design at full size, with made-up details, so that a clinic can see it before it chooses. */
export default async function DesignPage({ params }: P) {
  const w = (await params).world as WorldId, i = WORLDS.indexOf(w);
  if (i < 0) notFound();
  const from = w === "mela" || w === "kites" ? SAMPLES.patang : w === "sealink" ? SAMPLES.setu : SAMPLES.sunrise;
  const site: Site = { ...from, world: w, clock: false, photo: "", logo: "", photos: [], motion: "lively", name: { en: "Your Clinic's Name", mr: "तुमच्या क्लिनिकचे नाव", hi: "आपके क्लिनिक का नाम" } };
  const near = (n: number) => { const id = WORLDS[(i + n + WORLDS.length) % WORLDS.length]; return { id, name: WORLD[id].name }; };
  return <Design site={site} now={Date.now()} title={WORLD[w].name} tones={WORLD[w].toneNames} back={near(-1)} next={near(1)} />;
}
