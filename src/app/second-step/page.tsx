import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { adminGate } from "@/lib/admin";
import Gate from "./gate";
import "../admin/admin.css";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your code · Proveo", robots: { index: false, follow: false } };
/** Between the ordinary sign-in and the admin: a code from the admin's phone. */
export default async function SecondStep() {
  const g = await adminGate();
  if (g.step === "out") redirect("/login?next=/admin");
  if (g.step === "no") notFound();
  if (g.step === "in") redirect("/admin");
  return <main id="main" className="adm gate"><Gate set={g.step === "setup"} email={g.user.email || ""} /></main>;
}
