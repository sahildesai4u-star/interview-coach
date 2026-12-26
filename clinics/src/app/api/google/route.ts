import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { googleMode, JAR, safeNext, toGoogle } from "@/lib/google";
import { allow, ip, oops } from "@/lib/session";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const next = safeNext(new URL(req.url).searchParams.get("next")), m = googleMode();
  if (m === "off") return oops("Not found", 404);
  if (!allow(`google:${ip(req)}`, 20, 600)) return oops("Too many tries. Please wait a few minutes.", 429);
  if (m === "practice") redirect(`/practice/google${next ? "?next=/register" : ""}`);
  const g = toGoogle(next);
  (await cookies()).set(JAR, g.note, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 600 });
  redirect(g.url);
}
