import { notFound } from "next/navigation";
import { TEST } from "@/lib/config";
export const dynamic = "force-dynamic";
/** Test copies only: several pages of ours side by side at a phone's or a computer's width, to look them over. */
export default async function Looks({ searchParams }: { searchParams: Promise<{ d?: string; w?: string; h?: string }> }) {
  const q = await searchParams, list = String(q.d || "").split(",").filter((x) => /^\/[a-z0-9/?=&#-]*$/i.test(x)).slice(0, 12);
  if (!TEST || !list.length) notFound();
  return <div aria-hidden="true" style={{ display: "flex", flexWrap: "wrap", gap: 16, padding: 16, background: "#fff" }}>{list.map((x) => <iframe key={x} src={x} style={{ width: Number(q.w) || 390, height: Number(q.h) || 844, border: "1px solid #999", flex: "none" }} />)}</div>;
}
