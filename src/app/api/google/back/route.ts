import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { fromGoogle, googleMode, JAR } from "@/lib/google";
import { nextStop, oops, signIn } from "@/lib/session";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  if (googleMode() !== "google") return oops("Not found", 404);
  const jar = await cookies(), r = await fromGoogle(new URL(req.url).searchParams, jar.get(JAR)?.value || "").catch(() => null);
  jar.delete(JAR);
  if (!r) redirect("/login?google=failed");
  await signIn(r.email);
  const stop = await nextStop(r.email);
  redirect(stop === "/my" && r.next ? r.next : stop);
}
