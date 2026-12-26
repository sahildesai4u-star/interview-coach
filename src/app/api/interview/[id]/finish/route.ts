import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { loadOwnInterview } from "@/lib/interviews";
import { finishInterview } from "@/lib/finish-interview";
import { allow, tooMany } from "@/lib/rate-limit";

export const maxDuration = 300;

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user } = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  if (!allow(`finish:${user.id}`, 6, 60)) return tooMany();

  const { admin, interview } = await loadOwnInterview(id, user.id);
  if (!interview) return NextResponse.json({ error: "Interview not found." }, { status: 404 });
  const r = await finishInterview(admin, interview, user.email);
  return r.error ? NextResponse.json({ error: r.error }, { status: r.status }) : NextResponse.json({ ok: true, ...(r.sponsored ? { sponsored: true } : {}) });
}
