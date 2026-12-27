import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { allow, clientIp } from "@/lib/rate-limit";
import { sendEmail } from "@/lib/email";
import { SUPPORT_INBOX } from "@/lib/ticket-mail";

// Public enquiry form of Proveo Studio (proveo.in/enquire, and studio.proveo.in/enquire until that address moves there). Saves the enquiry and emails it to
// the support inbox with Reply-To set to the visitor, so a reply from the inbox goes straight to them.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NEEDS = new Set(["Clinic page", "Website", "Web app", "Payments", "Not sure yet"]);
const MAX_PER_EMAIL_PER_DAY = 10;
const clip = (v: unknown, n: number) => String(v ?? "").replace(/\r/g, "").trim().slice(0, n);
const oneLine = (v: unknown, n: number) => clip(v, n).replace(/\s+/g, " ");
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// The front at proveo.in, its host's own address for testing, the studio site and its Vercel previews.
function allowedOrigin(origin: string | null) {
  if (!origin) return null;
  try {
    const { protocol, hostname } = new URL(origin);
    if (protocol !== "https:") return null;
    if (hostname === "proveo.in" || hostname === "proveo-in.netlify.app" || hostname === "studio.proveo.in") return origin;
    if (hostname === "proveo-studio.vercel.app" || /^proveo-studio-[a-z0-9-]+-sahil-ea86\.vercel\.app$/.test(hostname)) return origin;
  } catch {}
  return null;
}

function cors(origin: string | null) {
  const o = allowedOrigin(origin);
  const h: Record<string, string> = { Vary: "Origin" };
  if (o) {
    h["Access-Control-Allow-Origin"] = o;
    h["Access-Control-Allow-Methods"] = "POST, OPTIONS";
    h["Access-Control-Allow-Headers"] = "Content-Type";
    h["Access-Control-Max-Age"] = "86400";
  }
  return h;
}

const reply = (origin: string | null, body: unknown, status = 200) => NextResponse.json(body, { status, headers: cors(origin) });

export async function OPTIONS(request: Request) {
  const origin = request.headers.get("origin");
  return new Response(null, { status: allowedOrigin(origin) ? 204 : 403, headers: cors(origin) });
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!allowedOrigin(origin)) return reply(origin, { error: "Not allowed." }, 403);
  if (!allow(`studio-enq:${clientIp(request)}`, 5, 600)) return reply(origin, { error: "Too many enquiries. Please wait a few minutes and try again." }, 429);

  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  if (clip(b.company_site, 200)) return reply(origin, { ok: true }); // spam trap filled: pretend success

  const needs = Array.isArray(b.needs) ? [...new Set(b.needs.map((n) => oneLine(n, 40)).filter((n) => NEEDS.has(n)))] : [];
  const row = {
    name: oneLine(b.name, 100),
    business: oneLine(b.business, 150) || null,
    email: oneLine(b.email, 200).toLowerCase(),
    phone: oneLine(b.phone, 20).replace(/[^\d+ ()-]/g, "") || null,
    needs,
    message: clip(b.message, 3000),
    page: oneLine(b.page, 120) || null,
  };
  if (!row.name) return reply(origin, { error: "Please add your name." }, 400);
  if (!EMAIL_RE.test(row.email)) return reply(origin, { error: "Please enter a valid email address." }, 400);
  if (row.message.length < 10) return reply(origin, { error: "Please tell us a little about what you need." }, 400);

  const admin = createAdminClient();
  const since = new Date(Date.now() - 86400000).toISOString();
  const { count } = await admin.from("studio_enquiries").select("id", { count: "exact", head: true }).eq("email", row.email).gte("created_at", since);
  // A generous daily limit against floods. It always says so: an enquiry is never dropped while showing "sent".
  if ((count || 0) >= MAX_PER_EMAIL_PER_DAY) return reply(origin, { error: "We already have several enquiries from this email today. Please write to support@proveo.in to add to them." }, 429);

  const { data, error } = await admin.from("studio_enquiries").insert(row).select("id").single();
  if (error || !data) {
    console.error("Studio enquiry failed", error?.message);
    return reply(origin, { error: "We couldn't send your enquiry. Please email support@proveo.in instead." }, 500);
  }

  const lines: [string, string][] = [
    ["Name", row.name],
    ["Business", row.business || "Not given"],
    ["Email", row.email],
    ["Phone", row.phone || "Not given"],
    ["Interested in", needs.length ? needs.join(", ") : "Not chosen"],
  ];
  const subject = `Studio enquiry: ${row.business || row.name}${needs.length ? ` (${needs.join(", ")})` : ""}`.slice(0, 150);
  const from = new URL(origin!).hostname === "studio.proveo.in" ? "studio.proveo.in" : "proveo.in";
  const text = `New enquiry from ${from}.\n\n${lines.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n----\n${row.message}\n----\n\nReply to this email to answer ${row.name} directly.`;
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:auto;color:#0f1330;line-height:1.55">
<p>New enquiry from ${from}.</p>
<table style="border-collapse:collapse;font-size:14px">${lines.map(([k, v]) => `<tr><td style="padding:4px 14px 4px 0;color:#566083">${esc(k)}</td><td style="padding:4px 0"><b>${esc(v)}</b></td></tr>`).join("")}</table>
<div style="border-left:3px solid #12a877;background:#f2fbf7;padding:12px 16px;margin:16px 0;white-space:pre-wrap">${esc(row.message)}</div>
<p style="font-size:12px;color:#566083">Reply to this email to answer ${esc(row.name)} directly.</p></div>`;

  const sent = await sendEmail({ to: SUPPORT_INBOX, subject, text, html, replyTo: row.email, side: "websites", kind: "team", ref: data.id });
  if (sent === "sent") await admin.from("studio_enquiries").update({ emailed: true }).eq("id", data.id);
  else console.error("Studio enquiry email not sent", sent, data.id);

  return reply(origin, { ok: true });
}
