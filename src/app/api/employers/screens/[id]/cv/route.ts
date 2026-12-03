import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

// Opens a candidate's CV. Any CV in the recruiter's own organization can always be opened,
// whatever its match score. RLS decides who may see the row; the file link lasts two minutes.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  const { data } = await supabase.from("cv_screens").select("storage_path").eq("id", id).maybeSingle();
  if (!data) return NextResponse.json({ error: "CV not found." }, { status: 404 });
  if (!data.storage_path) return NextResponse.json({ error: "This CV was deleted when the job posting ended." }, { status: 410 });

  const { data: signed, error } = await createAdminClient().storage.from("org-cvs").createSignedUrl(data.storage_path, 120);
  if (error || !signed?.signedUrl) return NextResponse.json({ error: "Couldn't open the file." }, { status: 500 });
  return NextResponse.redirect(signed.signedUrl);
}
