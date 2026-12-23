import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/safe-next";
import { notifySignup } from "@/lib/signup-alert";

// Email links (sign-up confirmation, sign-in link, password reset) land here.
// Works on any device or browser, unlike the code exchange, which needs the browser that started sign-up.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = safeNext(searchParams.get("next"));

  if (tokenHash && type) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) {
      if (data.user) notifySignup(data.user);
      return NextResponse.redirect(`${origin}${type === "recovery" ? "/auth/update-password" : next}`);
    }
  }
  return NextResponse.redirect(`${origin}/login?error=link`);
}
