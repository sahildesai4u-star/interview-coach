import { notFound } from "next/navigation";
import type { Site } from "@/lib/types";
import made from "../made.json";
import { Made } from "./made";
export default async function Page({ params, searchParams }: { params: Promise<{ kind: string }>; searchParams: Promise<Record<string, string>> }) {
  const { kind } = await params, q = await searchParams, m = (made as unknown as Record<string, Site>)[kind]; if (!m) notFound();
  const site = structuredClone(m); if (q.motion) site.motion = q.motion as "lively";
  for (const k of ["idea", "cast", "place", "light", "family", "frame", "shape", "dress"] as const) if (q[k] && site.rich) (site.rich as Record<string, unknown>)[k] = q[k];
  if (q.world) { site.rich = null; site.world = q.world as Site["world"]; }
  if (q.clock) site.clock = true;
  return <Made site={site} now={q.at ? Date.parse(q.at) : Date.now()} />;
}
