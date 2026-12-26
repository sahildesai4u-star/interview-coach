import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { account } from "@/lib/account";
import { date } from "@/lib/clinics";
import { googleMode } from "@/lib/google";
import { session, waitingFor } from "@/lib/session";
import { Foot, Head } from "../../chrome";
import { Security } from "./security";
export const metadata: Metadata = { title: "Sign-in and security" };
export default async function Page() {
  const [who, w] = await Promise.all([session(), waitingFor()]);
  if (!who) redirect("/login");
  const s = (await account(who.email))?.second, on = Boolean(s?.on);
  return (<><Head who={who} /><main className="narrow prose sec"><h1>Sign-in and security</h1>
    {w.step === "setup" && <p className="tell">You approve clinics, so your sign-in needs an authenticator. Set it up here and the approvals page opens.</p>}
    <h2>How you sign in</h2><p>With {who.email}, {googleMode() === "off" ? "by a code we email you" : "through Google or by a code we email you"}. There is no password that someone could guess or steal.</p>
    <h2>Authenticator app</h2><Security on={on} since={on && s?.since ? date(s.since) : ""} left={s?.paper.length ?? 0} /></main><Foot /></>);
}
