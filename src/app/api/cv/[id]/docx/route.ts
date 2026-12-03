import { getUser } from "@/lib/supabase/server";
import { AlignmentType, BorderStyle, Document, Packer, Paragraph, TextRun } from "docx";
import type { Resume } from "@/lib/claude";

// Downloads a paid CV as a Word file (the most ATS-friendly format).
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await getUser();
  if (!user) return new Response("Please sign in.", { status: 401 });

  // Only the owner's own, paid build (checked here as well as by Row Level Security).
  const { data: build } = await supabase.from("cv_builds").select("paid").eq("id", id).eq("user_id", user.id).maybeSingle();
  if (!build?.paid) return new Response("Not available.", { status: 404 });
  const { data } = await supabase.from("cv_build_results").select("resume").eq("build_id", id).eq("user_id", user.id).maybeSingle();
  if (!data) return new Response("Not available.", { status: 404 });
  const r = data.resume as Resume;

  const FONT = "Calibri";
  const heading = (text: string) =>
    new Paragraph({
      spacing: { before: 240, after: 80 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "444444", space: 2 } },
      children: [new TextRun({ text: text.toUpperCase(), bold: true, size: 22, font: FONT })],
    });
  const body = (text: string, opts: { bold?: boolean; italics?: boolean } = {}) =>
    new Paragraph({ spacing: { after: 60 }, children: [new TextRun({ text, size: 21, font: FONT, ...opts })] });
  const bullet = (text: string) =>
    new Paragraph({ bullet: { level: 0 }, spacing: { after: 40 }, children: [new TextRun({ text, size: 21, font: FONT })] });

  const contact = [r.contact.email, r.contact.phone, r.contact.location, r.contact.linkedin].filter(Boolean).join("  |  ");
  const children: Paragraph[] = [
    new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: r.name, bold: true, size: 34, font: FONT })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 40 }, children: [new TextRun({ text: r.headline, size: 22, font: FONT })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120 }, children: [new TextRun({ text: contact, size: 19, font: FONT })] }),
    heading("Professional Summary"),
    body(r.summary),
    heading("Skills"),
    body(r.skills.join("  •  ")),
    heading("Experience"),
  ];
  for (const e of r.experience) {
    children.push(
      new Paragraph({
        spacing: { before: 120, after: 20 },
        children: [
          new TextRun({ text: `${e.title} — ${e.company}`, bold: true, size: 21, font: FONT }),
          new TextRun({ text: `${e.location ? `, ${e.location}` : ""}`, size: 21, font: FONT }),
        ],
      }),
      body(`${e.start} – ${e.end}`, { italics: true }),
      ...e.bullets.map(bullet),
    );
  }
  children.push(heading("Education"), ...r.education.map((e) => body(`${e.degree} — ${e.institution}${e.year ? ` (${e.year})` : ""}`)));
  if (r.certifications.length) children.push(heading("Certifications"), ...r.certifications.map(bullet));
  for (const x of r.extras) children.push(heading(x.heading), ...x.items.map(bullet));

  const doc = new Document({
    sections: [{ properties: { page: { margin: { top: 720, bottom: 720, left: 900, right: 900 } } }, children }],
  });
  const buffer = await Packer.toBuffer(doc);
  const filename = `${r.name.replace(/[^a-zA-Z0-9]+/g, "_")}_CV.docx`;
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
