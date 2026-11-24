import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { extractCvText } from "@/lib/cv";
import { summarizeCv } from "@/lib/claude";
import { MAX_CV_BYTES } from "@/lib/config";

export const maxDuration = 60;

// Saves onboarding details. The CV is optional if one is already on file.
export async function POST(request: Request) {
  const { supabase, user } = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  const form = await request.formData();
  const fullName = String(form.get("full_name") || "").trim();
  const targetRole = String(form.get("target_role") || "").trim();
  const experienceLevel = String(form.get("experience_level") || "").trim();
  const industry = String(form.get("industry") || "").trim() || null;
  const language = String(form.get("interview_language") || "English");
  const cv = form.get("cv");

  if (!targetRole || !experienceLevel) {
    return NextResponse.json({ error: "Please add the role you're aiming for and your experience." }, { status: 400 });
  }

  const update: Record<string, unknown> = {
    full_name: fullName || null,
    target_role: targetRole,
    experience_level: experienceLevel,
    industry,
    interview_language: language,
    updated_at: new Date().toISOString(),
  };

  if (cv instanceof File && cv.size > 0) {
    if (cv.size > MAX_CV_BYTES) {
      return NextResponse.json({ error: "CV must be under 5 MB." }, { status: 400 });
    }
    let text: string;
    try {
      text = await extractCvText(cv);
    } catch (e) {
      return NextResponse.json({ error: (e as Error).message }, { status: 400 });
    }
    if (text.length < 200) {
      return NextResponse.json(
        { error: "We couldn't read enough text from this CV. If it's a scanned image, please upload a text-based PDF or Word file." },
        { status: 400 },
      );
    }

    const ext = cv.name.toLowerCase().endsWith(".pdf") ? "pdf" : "docx";
    const path = `${user.id}/cv-${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from("cvs").upload(path, cv, { upsert: true });
    if (upErr) return NextResponse.json({ error: "Upload failed. Please try again." }, { status: 500 });

    try {
      update.cv_summary = await summarizeCv(text);
    } catch (e) {
      console.error("CV summary failed", e);
      update.cv_summary = null;
    }
    update.cv_text = text;
    update.cv_file_path = path;
  } else {
    const { data: existing } = await supabase.from("profiles").select("cv_text").eq("id", user.id).single();
    if (!existing?.cv_text) {
      return NextResponse.json({ error: "Please upload your latest CV." }, { status: 400 });
    }
  }

  update.onboarded = true;
  const { error } = await supabase.from("profiles").update(update).eq("id", user.id);
  if (error) return NextResponse.json({ error: "Couldn't save your profile." }, { status: 500 });

  return NextResponse.json({ ok: true });
}
