import { NextResponse } from "next/server";
import { requireOrg, screensBlocked, type Org } from "@/lib/employers";
import { orgBillingBlock } from "@/lib/org-billing";
import { isOn } from "@/lib/switches";
import { extractCvText } from "@/lib/cv";
import { screenCvAgainstJd } from "@/lib/claude";
import { ORG_DAILY_SCREEN_CAP, ORG_MAX_CV_BYTES, ORG_SCREEN_BATCH } from "@/lib/config";
import { roleOpen } from "@/lib/role-retention";

export const maxDuration = 60;

type Result = {
  name: string;
  status: "ok" | "duplicate" | "failed" | "quota";
  message?: string;
  id?: string;
  match_pct?: number;
};

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;

// Screens one small batch of CVs (the browser sends batches of up to ORG_SCREEN_BATCH, one after another,
// and shows "12 of 40 screened"). Each CV: read text -> score against the JD -> store file -> charge one screen.
// A screen is reserved (atomically) before the AI reads the CV, and given back if anything after that fails,
// so the AI is never called without quota and failed files never use up quota.
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Couldn't read the upload." }, { status: 400 });
  const roleId = String(form.get("roleId") || "");
  if (!roleId) return NextResponse.json({ error: "Missing role." }, { status: 400 });

  const g = await requireOrg(roleId);
  if (!g.ok) return g.response;
  if (g.role && !roleOpen(g.role)) return NextResponse.json({ error: "This job posting has ended, so its candidates' CVs have been deleted. Create a new posting to continue." }, { status: 410 });
  if (!(await isOn("employer_screening"))) return NextResponse.json({ error: "CV screening is paused for maintenance. Please try again later." }, { status: 503 });
  const { admin } = g;
  const role = g.role!;
  const billingBlock = await orgBillingBlock(admin, g.org.id);
  if (billingBlock) return NextResponse.json({ error: billingBlock }, { status: 402 });
  if (!role.jd_text) return NextResponse.json({ error: "This role has no job description to match against." }, { status: 400 });

  // The employer confirms the candidates were told (DPDP Act): screening is done on their behalf, under their notice.
  if (form.get("notice") !== "1") return NextResponse.json({ error: "Please confirm the candidates were told their CV may be screened." }, { status: 400 });
  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) return NextResponse.json({ error: "No files received." }, { status: 400 });

  // Per-organization abuse guard: ORG_DAILY_SCREEN_CAP screens per rolling 24 hours.
  const { data: orgRoles } = await admin.from("org_roles").select("id").eq("org_id", g.org.id);
  const { count: today } = await admin
    .from("cv_screens")
    .select("id", { count: "exact", head: true })
    .in("org_role_id", (orgRoles || []).map((r) => r.id))
    .gte("created_at", new Date(Date.now() - 86400000).toISOString());
  const capLeft = ORG_DAILY_SCREEN_CAP - (today || 0);
  if (capLeft <= 0) {
    return NextResponse.json({ error: `Daily limit of ${ORG_DAILY_SCREEN_CAP} CVs reached. You can continue tomorrow.` }, { status: 429 });
  }

  // Fresh quota view (not the cached one) so a trial that just ran out is stopped before any AI cost.
  const { data: freshOrg } = await admin.from("organizations").select("*").eq("id", g.org.id).single();
  const org = freshOrg as Org;

  const batch = files.slice(0, Math.min(ORG_SCREEN_BATCH, capLeft));
  const results: Result[] = [];
  for (const f of files.slice(batch.length)) {
    results.push({ name: f.name, status: "failed", message: "Not processed in this batch. Please upload it again." });
  }

  const processed = await Promise.all(
    batch.map(async (file): Promise<Result> => {
      const name = file.name;
      const fail = (message: string): Result => ({ name, status: "failed", message });
      const lower = name.toLowerCase();
      if (!lower.endsWith(".pdf") && !lower.endsWith(".docx")) return fail("Only PDF or Word (.docx) files are supported.");
      if (file.size > ORG_MAX_CV_BYTES) return fail("File is larger than 4 MB.");
      if (screensBlocked(org)) return { name, status: "quota", message: "No screens left on your plan." };

      let text: string;
      try {
        text = await extractCvText(file);
      } catch {
        return fail("Couldn't read this file. It may be damaged or password-protected.");
      }
      if (text.length < 150) return fail("No readable text found (it may be a scanned image). Ask for a text-based PDF or Word file.");

      // Reserve one screen BEFORE the AI call. The database function is atomic and refuses when the plan has none left.
      const { data: charged, error: rpcErr } = await admin.rpc("consume_org_quota", { p_org: g.org.id, p_kind: "screen" });
      if (rpcErr) {
        console.error("Quota charge failed", rpcErr.message);
        return fail("Couldn't record usage. Please try again.");
      }
      if (charged !== true) return { name, status: "quota", message: "No screens left on your plan." };
      const refund = () => admin.rpc("refund_org_quota", { p_org: g.org.id, p_kind: "screen" }).then(() => null, () => null);

      let scored;
      try {
        scored = await screenCvAgainstJd({ cvText: text, roleTitle: role.title, jdText: role.jd_text! });
      } catch (e) {
        console.error("CV screening failed", (e as Error).message);
        await refund();
        return fail("The AI scorer failed for this file. Please try it again.");
      }

      const email = (scored.candidate_email || text.match(EMAIL_RE)?.[0] || "").trim().toLowerCase() || null;

      // Same candidate twice in one role: don't charge or duplicate.
      if (email) {
        const { data: existing } = await admin
          .from("cv_screens")
          .select("id")
          .eq("org_role_id", role.id)
          .eq("candidate_email", email)
          .limit(1);
        if (existing && existing.length > 0) {
          await refund();
          return { name, status: "duplicate", message: "Already screened for this role.", id: existing[0].id };
        }
      }

      const id = crypto.randomUUID();
      const safeName = name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
      const path = `${g.org.id}/${role.id}/${id}-${safeName}`;
      const { error: upErr } = await admin.storage
        .from("org-cvs")
        .upload(path, Buffer.from(await file.arrayBuffer()), { contentType: lower.endsWith(".pdf") ? "application/pdf" : "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
      if (upErr) {
        console.error("CV upload failed", upErr.message);
        await refund();
        return fail("Couldn't store this file. Please try again.");
      }

      const summary = (scored.ai_instruction_in_cv ? "⚠ This CV contains text aimed at an AI screener; it was scored on merit only. " : "") + scored.summary.trim();
      const { error: insErr } = await admin.from("cv_screens").insert({
        id,
        org_role_id: role.id,
        candidate_name: scored.candidate_name?.trim().slice(0, 150) || null,
        candidate_email: email,
        storage_path: path,
        match_pct: Math.max(0, Math.min(100, Math.round(scored.match_pct))),
        summary: summary.slice(0, 500),
        missing_must_haves: (scored.missing_must_haves || []).slice(0, 8).map((s) => String(s).slice(0, 120)),
        status: "screened",
        cv_text: text.slice(0, 20000), // kept for the CV follow-up questions in the interview
      });
      if (insErr) {
        console.error("Saving screen failed", insErr.message);
        await admin.storage.from("org-cvs").remove([path]);
        await refund();
        return fail("Couldn't save the result. Please try again.");
      }
      return { name, status: "ok", id, match_pct: Math.round(scored.match_pct) };
    }),
  );
  results.unshift(...processed);

  const { data: after } = await admin.from("organizations").select("used_screens, included_screens, plan").eq("id", g.org.id).single();
  return NextResponse.json({ results, quota: after });
}
