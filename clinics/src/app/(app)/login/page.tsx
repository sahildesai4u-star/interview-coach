import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { session } from "@/lib/session";
import { Front } from "@/components/front";
import { Foot, Head } from "../chrome";
import { LoginForm } from "./form";
export const metadata: Metadata = { title: "Sign in" };
export default async function Login() {
  const who = await session();
  if (who) redirect(who.admin ? "/desk" : "/my");
  return (<><Head /><main className="narrow split"><div><h1>Open your clinic&apos;s page</h1><p>Use the email you applied with. We send a code, so there is no password to remember.</p><LoginForm /></div><Front name="Come in" up={0.62} /></main><Foot /></>);
}
