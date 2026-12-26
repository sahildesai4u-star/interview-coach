import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { session, waitingFor } from "@/lib/session";
import { googleMode } from "@/lib/google";
import { Front } from "@/components/front";
import { Foot, Head } from "../chrome";
import { LoginForm } from "./form";
export const metadata: Metadata = { title: "Sign in" };
export default async function Login({ searchParams }: { searchParams: Promise<{ google?: string }> }) {
  const [who, wait, q] = await Promise.all([session(), waitingFor(), searchParams]);
  if (wait.step === "code") redirect("/login/second");
  if (who) redirect(who.admin ? "/desk" : "/my");
  return (<><Head /><main className="narrow split"><div><h1>Open your clinic’s page</h1><p>Use the email you applied with. There is no password to remember.</p>{q.google === "failed" && <p className="err" role="alert">Google didn’t finish the sign-in. Please try again, or use a code by email.</p>}<LoginForm google={googleMode() !== "off"} /></div><Front name="Come in" up={0.62} /></main><Foot /></>);
}
