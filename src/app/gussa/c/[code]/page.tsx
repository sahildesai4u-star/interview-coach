import type { Metadata } from "next";
import { redirect } from "next/navigation";
import GussaPage from "@/components/gussa/gussa-page";
import { CALLERS } from "@/lib/gussa/shared";
import { readChallenge } from "@/lib/gussa/token";
import { isOn } from "@/lib/switches";

type Props = { params: Promise<{ code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = readChallenge((await params).code);
  return {
    title: c ? `${c.score} to beat on the Gussa Test · Proveo` : "The Gussa Test · Proveo",
    description: c ? `They took ${CALLERS[c.caller].name} from ${c.start} to ${c.final}. Same angry customer, your turn. Free, no sign-up.` : "Calm down an angry customer. Free, no sign-up.",
    robots: { index: false },
  };
}

export default async function Page({ params }: Props) {
  if (!(await isOn("gussa_test"))) redirect("/");
  const { code } = await params;
  const c = readChallenge(code);
  if (!c) redirect("/gussa");
  return <GussaPage rival={{ ...c, code }} />;
}
