import type { Metadata } from "next";
import { redirect } from "next/navigation";
import GussaPage from "@/components/gussa/gussa-page";
import { seo } from "@/lib/seo";
import { isOn } from "@/lib/switches";

export const metadata: Metadata = seo({
  title: "The Gussa Test: calm down an angry customer · Proveo",
  description: "A furious customer is calling. Pick up, calm him down in Hinglish or English, then hear what two interviewers say about you. Free, no sign-up.",
  path: "/gussa",
  ownImage: true,
});
export const dynamic = "force-dynamic";

export default async function Page() {
  if (!(await isOn("gussa_test"))) redirect("/");
  return <GussaPage />;
}
