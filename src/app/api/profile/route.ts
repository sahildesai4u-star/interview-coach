import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { extractCvText } from "@/lib/cv";
import { summarizeCv } from "@/lib/claude";
import { namesMatch } from "@/lib/identity";
import { MAX_CV_BYTES, MAX_CV_UPLOADS_30D } from "@/lib/config";
import { allow, tooMany } from "@/lib/rate-limit";
import { notifyTeam } from "@/lib/alerts";

const LANGUAGES = ["English", "Hinglish (Hindi + English)"];

export const maxDuration = 60;

// Saves profile details and (optionally) a new CV.
// Same-person rule: the first CV's name is locked to the account; later CVs must match it.
export async function POST(request: Request) {
  const { user } = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  if (!allow(`profile:${user.id}`, 6, 600)) return tooMany();
  const admin = createAdminClient();

  const { data: profile } = await admin.from("profiles").select("*").eq("id", user.id).single();
  if (!profile) return NextResponse.json({ error: "Profile not found. Please sign out and in again." }, { status: 404 });

  if (profile.blocked) {
    return NextResponse.json({ error: "Your account is on hold. Please contact support from the Help page." }, { status: 403 });
  }

  const form = await request.formData();
  const fullName = String(form.get("full_name") || "").trim().slice(0, 120);
  const targetRole = String(form.get("target_role") || "").trim().slice(0, 150);
  const experienceLevel = String(form.get("experience_level") || "").trim();
  const industry = String(form.get("industry") || "").trim().slice(0, 100) || null;
  const languageRaw = String(form.get("interview_language") || "English");
  const language = LANGUAGES.includes(languageRaw) ? languageRaw : "English";
  const dateRaw = String(form.get("interview_date") || "").trim();
  const interviewDate = /^\d{4}-\d{2}-\d{2}$/.test(dateRaw) ? dateRaw : null;
  const cv = form.get("cv");

  if (!targetRole || !experienceLevel) {
    return NextResponse.json({ error: "Please add the role you're aiming for and your experience." }, { status: 400 });
  }

  const update: Record<string, unknown> = {
    target_role: targetRole,
    experience_level: experienceLevel,
    industry,
    interview_language: language,
    interview_date: interviewDate,
    updated_at: new Date().toISOString(),
  };

  // Display name: once the account is locked to a person, the name can only change to a matching variant.
  if (fullName) {
    if (profile.identity_name && !namesMatch(fullName, profile.identity_name)) {
      return NextResponse.json(
        { error: `This account belongs to ${profile.identity_name}. Each account is for one person — please create your own account to practise.` },
        { status: 403 },
      );
    }
    update.full_name = fullName;
  }

  let oldCvPath: string | null = null;
  if (cv instanceof File && cv.size > 0) {
    if (cv.size > MAX_CV_BYTES) return NextResponse.json({ error: "CV must be under 4 MB." }, { status: 400 });

    // Upload limit: MAX_CV_UPLOADS_30D per rolling 30 days.
    const windowStart = profile.cv_window_start ? new Date(profile.cv_window_start) : null;
    const windowActive = windowStart && Date.now() - windowStart.getTime() < 30 * 86400 * 1000;
    const uploads = windowActive ? profile.cv_uploads_30d || 0 : 0;
    if (uploads >= MAX_CV_UPLOADS_30D) {
      return NextResponse.json({ error: `You can update your CV up to ${MAX_CV_UPLOADS_30D} times a month. Please try again later.` }, { status: 429 });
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

    // Count this upload BEFORE the AI reads it, so failed or rejected attempts still use up the monthly limit.
    const windowStartIso = windowActive ? profile.cv_window_start : new Date().toISOString();
    await admin.from("profiles").update({ cv_uploads_30d: uploads + 1, cv_window_start: windowStartIso }).eq("id", user.id);

    let summary;
    try {
      summary = await summarizeCv(text);
    } catch (e) {
      console.error("CV summary failed", e);
      return NextResponse.json({ error: "Couldn't read your CV right now. Please try again in a minute." }, { status: 502 });
    }

    const cvName = summary.name?.trim() || null;
    if (!cvName) {
      return NextResponse.json({ error: "We couldn't find your name on this CV. Please make sure your full name is at the top." }, { status: 400 });
    }
    if (profile.identity_name && !namesMatch(cvName, profile.identity_name)) {
      console.warn("Identity mismatch on CV upload", { user: user.id });
      return NextResponse.json(
        { error: `This CV belongs to a different person (${cvName}). This account is registered to ${profile.identity_name} — each account is for one person. Ask them to create their own free account.` },
        { status: 403 },
      );
    }

    const ext = cv.name.toLowerCase().endsWith(".pdf") ? "pdf" : "docx";
    const path = `${user.id}/cv-${Date.now()}.${ext}`;
    const { error: upErr } = await admin.storage.from("cvs").upload(path, cv, { upsert: true, contentType: ext === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
    if (upErr) return NextResponse.json({ error: "Upload failed. Please try again." }, { status: 500 });

    Object.assign(update, {
      cv_summary: summary,
      cv_text: text,
      cv_file_path: path,
      identity_name: profile.identity_name || cvName,
    });
    // The old CV file is no longer needed once the new one is saved.
    if (profile.cv_file_path && profile.cv_file_path !== path) oldCvPath = profile.cv_file_path;
    if (!fullName && !profile.full_name) update.full_name = cvName;
  } else if (!profile.cv_text) {
    return NextResponse.json({ error: "Please upload your latest CV." }, { status: 400 });
  }

  update.onboarded = true;
  const { error } = await admin.from("profiles").update(update).eq("id", user.id);
  if (error) return NextResponse.json({ error: "Couldn't save your profile." }, { status: 500 });
  if (!profile.onboarded) {
    notifyTeam(`signup:${user.id}`, "Proveo: new sign-up", [
      `${(update.full_name as string | undefined) || profile.full_name || "A new user"} (${user.email || "no email"}) has set up an account.`,
      `Target role: ${targetRole}. Experience: ${experienceLevel}.`,
    ]);
  }
  if (oldCvPath) await admin.storage.from("cvs").remove([oldCvPath]).catch(() => null);
  return NextResponse.json({ ok: true });
}
