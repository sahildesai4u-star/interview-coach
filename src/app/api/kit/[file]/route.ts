import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdminUser } from "@/lib/admin";
import { hasBoughtKit } from "@/lib/kit";
import { allow, tooMany } from "@/lib/rate-limit";
import { TL_KIT, type KitFile } from "@/lib/config";

// Sends a buyer (or an admin checking the files) to a download link that works for two minutes.
export async function GET(request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!Object.hasOwn(TL_KIT.files, file)) return NextResponse.json({ error: "File not found." }, { status: 404 });

  const { user } = await getUser();
  if (!user) return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent("/team-leader-kit#buy")}`, request.url), 303);
  if (!(await hasBoughtKit(user.id)) && !(await isAdminUser(user.id))) return NextResponse.redirect(new URL("/team-leader-kit#buy", request.url), 303);
  if (!allow(`kit:${user.id}`, 30, 3600)) return tooMany();

  const f = TL_KIT.files[file as KitFile];
  const { data, error } = await createAdminClient().storage.from(TL_KIT.bucket).createSignedUrl(f.path, 120, { download: f.name });
  if (error || !data) {
    console.error("Kit download failed", file, error?.message);
    return NextResponse.json({ error: "We couldn't open that file. Please try again, or contact support." }, { status: 502 });
  }
  const res = NextResponse.redirect(data.signedUrl, 303);
  res.headers.set("Cache-Control", "no-store");
  return res;
}
