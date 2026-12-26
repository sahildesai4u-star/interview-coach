import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { TL_KIT } from "@/lib/config";
import { sendEmail } from "@/lib/email";

/** A paid payment for the kit is the right to download it. A refund marked "failed" in payments takes it away again. */
export async function hasBoughtKit(userId: string) {
  const { count } = await createAdminClient()
    .from("payments")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("purpose", TL_KIT.purpose)
    .eq("status", "paid");
  return (count || 0) > 0;
}

/** Sends the buyer a link back to their files. Never throws: the purchase is complete with or without it. */
export async function emailKitLink(admin: ReturnType<typeof createAdminClient>, userId: string) {
  try {
    const { data } = await admin.auth.admin.getUserById(userId);
    const to = data.user?.email;
    if (!to) return;
    const url = `${(process.env.NEXT_PUBLIC_SITE_URL || "https://proveo.in").replace(/\/$/, "")}/team-leader-kit#buy`;
    await sendEmail({
      kind: "kit",
      to,
      subject: "Your Team Leader Interview Kit",
      text: `Thanks for buying the Team Leader Interview Kit.\n\nDownload the two PDFs and the Excel test here: ${url}\n\nSign in with this email address. The files stay in your account, so you can come back for them.\n\nIf a file doesn't open, reply through ${url.replace("/team-leader-kit#buy", "/support")} and we'll sort it out.\n\nGood luck with the interview.\nProveo`,
      html: `<p>Thanks for buying the Team Leader Interview Kit.</p><p><a href="${url}">Download the two PDFs and the Excel test</a></p><p>Sign in with this email address. The files stay in your account, so you can come back for them.</p><p>If a file doesn't open, <a href="${url.replace("/team-leader-kit#buy", "/support")}">tell us</a> and we'll sort it out.</p><p>Good luck with the interview.<br>Proveo</p>`,
    });
  } catch (e) {
    console.error("Kit email failed", (e as Error).message);
  }
}
